/*
	for Vector3(x,z,y)
	x-axis refers to perpendicular to lane
	z-axis refers to normal to lane
	y-axis refers to parallel to lane
*/

const canvas = document.getElementById("renderCanvas");

var currScene = 0;
var state = 0;
var carSelectNum = 0;
var mainMenuScene, carSelectScene, gameScene;
var cam, light;

var car, carMesh;

const step = 1 / 120;
const frames = [[]];
let islandMesh, islandMeshMat;

//physics info for pins and car
var pinPHYSICS = { mass: 5, restitution: 0.0 };
var carPHYSICS = { mass: 10, restitution: 0.0 };

const vehicleNames = ["Classic", "Pickup", "Racer"];

async function createVehicle(scene, index) {
    const root = new BABYLON.TransformNode(vehicleNames[index], scene);
    if (index === 0) {
        const model = await BABYLON.SceneLoader.ImportMeshAsync("Car", "obj/", "car.babylon", scene);
        const classic = model.meshes[0];
        classic.parent = root;
        classic.scaling.set(3, 2, 5);
        classic.position.y = -3;
        return root;
    }

    const truck = index === 1;
    function paint(hex) {
        const mat = new BABYLON.StandardMaterial(hex, scene);
        mat.diffuseColor = BABYLON.Color3.FromHexString(hex);
        return mat;
    }
    const body = paint(truck ? "#F68C23" : "#00BBD0");
    const rubber = paint("#171B28"), glass = paint("#214463"), trim = paint("#F1F5FF");
    const red = paint("#FF3020");
    function part(mesh, material, x, y, z) {
        mesh.parent = root;
        mesh.position.set(x, y, z);
        mesh.material = material;
        return mesh;
    }
    function box(material, width, height, depth, x, y, z) {
        return part(BABYLON.MeshBuilder.CreateBox("panel", {width, height, depth}, scene), material, x, y, z);
    }
    const y = truck ? -2 : -3;
    box(body, 6, truck ? 2.5 : 1.5, 10, 0, y, 0);
    box(rubber, 6.2, .45, 10.2, 0, y - .7, 0);
    box(glass, 5.3, truck ? 2.5 : 1.5, 4, 0, y + (truck ? 2.3 : 1.4), truck ? 1 : -.5);
    box(body, 5.5, .35, 4.2, 0, y + (truck ? 3.6 : 2.2), truck ? 1 : -.5);
    if (truck) {
        box(rubber, 5, .2, 3.6, 0, y + 1.25, -3);
        box(body, 6, 1, .4, 0, y + 1.7, -4.8);
    } else {
        box(rubber, 6.8, .35, 1, 0, y + 2, -4.5);
    }
    for (const side of [-1, 1]) {
        if (truck) box(body, .5, 1, 4, side * 2.75, y + 1.7, -3);
        else {
            box(trim, .55, .1, 3.5, side * .6, y + .75, 3.25);
            box(rubber, .25, 1.2, .5, side * 2, y + 1.35, -4.5);
        }
        box(red, 1.4, .55, .15, side * 2, y + .3, -5);
        box(trim, 1.4, .55, .15, side * 2, y + .3, 5);
        for (const z of [-3.2, 3.2]) {
            const diameter = truck ? 3.4 : 2.4;
            for (const hub of [false, true]) {
                const wheel = BABYLON.MeshBuilder.CreateCylinder("wheel", {
                    diameter: hub ? diameter * .55 : diameter, height: hub ? 1.25 : 1.2, tessellation: 24
                }, scene);
                part(wheel, hub ? trim : rubber, side * 3, diameter / 2 - 5, z).rotation.z = Math.PI / 2;
            }
        }
    }
    return root;
}

const entry = document.getElementById("entry");
const slots = document.querySelectorAll("#initials span");
const characters = document.getElementById("characters");
const erase = document.getElementById("erase");
const proceed = document.getElementById("continue");
let playerName = "";
let cursor = 0;

function showInitials(name) {
    playerName = name;
    slots.forEach((slot, i) => {
        slot.textContent = name[i] || "";
        slot.classList.toggle("active", i === name.length);
    });
    erase.disabled = !name.length;
    proceed.disabled = name.length !== slots.length;
}

function selectCharacter(index) {
    characters.children[cursor].tabIndex = -1;
    cursor = index;
    const key = characters.children[cursor];
    key.tabIndex = 0;
    key.focus();
}

function appendCharacter(index) {
    if (!proceed.disabled) return;
    selectCharacter(index);
    showInitials(playerName + characters.children[index].textContent);
    if (!proceed.disabled) proceed.focus();
}

const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890";
Array.from(alphabet).forEach((letter, i) => {
    const button = document.createElement("button");
    button.textContent = letter;
    button.tabIndex = -1;
    button.onclick = () => appendCharacter(i);
    characters.append(button);
});

erase.onclick = () => {
    showInitials(playerName.slice(0, -1));
    selectCharacter(cursor);
};
proceed.onclick = () => {
    document.getElementById("player").textContent = playerName;
    entry.close();
    currScene = 1;
};

entry.addEventListener("keydown", event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const moves = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -6, ArrowDown: 6 };
    const key = event.key;
    if (key in moves) {
        event.preventDefault();
        if (proceed.disabled) {
            selectCharacter((cursor + moves[key] + alphabet.length) % alphabet.length);
        } else {
            (document.activeElement === proceed ? erase : proceed).focus();
        }
    } else if (key === "Backspace" || key === "Delete") {
        event.preventDefault();
        erase.click();
    } else if (/^[a-z0-9]$/i.test(key)) {
        event.preventDefault();
        if (!event.repeat) appendCharacter(alphabet.indexOf(key.toUpperCase()));
    } else if (event.repeat && (key === "Enter" || key === " ")) {
        event.preventDefault();
    }
});

const sheet = document.getElementById("sheet");
for (let frame = 1; frame <= 10; frame++) {
    const cell = document.createElement("section");
    const title = document.createElement("header");
    title.textContent = frame;
    const boxes = document.createElement("div");
    for (let j = 0; j < (frame === 10 ? 3 : 2); j++) {
        boxes.append(document.createElement("span"));
    }
    cell.append(title, boxes, document.createElement("b"));
    sheet.append(cell);
}

const home = document.getElementById("home");
const garage = document.getElementById("garage");
const start = document.getElementById("start");
const mainMenu = document.getElementById("main-menu");
const play = document.getElementById("play");
const race = document.getElementById("race");
start.disabled = false;
start.focus({ preventScroll: true });
const studio = document.getElementById("studio");
let studioTimer;
home.addEventListener("click", event => {
    if (!start.hidden && !start.contains(event.target)) start.click();
});
start.onclick = () => {
    home.hidden = true;
    studio.hidden = false;
    studio.focus({ preventScroll: true });
    studioTimer = setTimeout(finishIntro, 2000);
};
studio.onclick = finishIntro;

function finishIntro() {
    clearTimeout(studioTimer);
    studio.hidden = true;
    home.hidden = false;
    start.hidden = true;
    mainMenu.hidden = false;
    play.focus({ preventScroll: true });
}

if (location.hash === "#menu") {
    history.replaceState(null, "", location.pathname + location.search);
    finishIntro();
}

play.onclick = () => {
    showInitials("");
    entry.showModal();
    selectCharacter(0);
};

function createMainMenuScene() {
    home.hidden = false;
    garage.hidden = true;
    document.body.className = "title";
    if (!mainMenuScene) {
        mainMenuScene = new BABYLON.Scene(engine);
        mainMenuScene.createDefaultCameraOrLight();
    }
    return mainMenuScene;
}

function createCarSelectScene() {
    home.hidden = true;
    garage.hidden = false;
    document.body.className = "workshop";
    document.getElementById("driver").textContent = playerName;
    if (carSelectScene) return carSelectScene;

    const scene = carSelectScene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0, 0, 0, 0);
    const camera = new BABYLON.FreeCamera("garage", new BABYLON.Vector3(13, 7, 21), scene);
    camera.setTarget(new BABYLON.Vector3(0, -1, 0));
    const fill = new BABYLON.HemisphericLight("fill", BABYLON.Axis.Y, scene);
    fill.intensity = 1.25;
    const rim = new BABYLON.DirectionalLight("rim", new BABYLON.Vector3(1, -1, 1), scene);
    rim.diffuse = new BABYLON.Color3(.35, .9, 1);
    rim.intensity = .75;
    const previews = [];
    function choose(offset) {
        carSelectNum = (carSelectNum + offset + vehicleNames.length) % vehicleNames.length;
        previews.forEach((model, i) => model.setEnabled(i === carSelectNum));
        document.getElementById("vehicle").textContent = vehicleNames[carSelectNum];
        document.getElementById("number").textContent = "0" + (carSelectNum + 1) + " / 03";
        race.disabled = !previews[carSelectNum];
    }
    vehicleNames.forEach(async (_, i) => {
        previews[i] = await createVehicle(scene, i);
        choose(0);
    });
    scene.registerBeforeRender(() => {
        camera.fov = 2 * Math.atan(Math.max(.49, .36 / engine.getAspectRatio(camera)));
        const preview = previews[carSelectNum];
        if (preview && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
            preview.rotation.y += engine.getDeltaTime() * .00045;
        }
    });
    document.getElementById("previous").onclick = () => choose(-1);
    document.getElementById("next").onclick = () => choose(1);
    document.getElementById("back").onclick = () => currScene = 0;
    race.onclick = () => currScene = 2;
    window.addEventListener("keydown", event => {
        if (state !== 1) return;
        if (event.key === "ArrowLeft") choose(-1);
        if (event.key === "ArrowRight") choose(1);
        if (event.key === "Escape") currScene = 0;
    });
    choose(0);
    return scene;
}

function updateBoard(done = false) {
    const board = document.getElementById("scoreboard");
    const rolls = frames[frames.length - 1];
    const status = done ? "Final" : "Frame " + frames.length + " | Roll " + (rolls.length + 1);
    board.firstElementChild.textContent = status + "    |    Score: " + Bowling.runningScore(frames);
    const cells = sheet.querySelectorAll("section:not(:first-child)");
    const totals = Bowling.frameTotals(frames, done);
    Array.from(cells).forEach((cell, i) => {
        const rolls = frames[i] || [];
        const marks = Bowling.rollMarks(rolls, i);
        Array.from(cell.querySelectorAll("span")).forEach((box, j) => {
            box.textContent = marks[j] ?? "";
        });
        cell.lastElementChild.textContent = totals[i] ?? "";
        cell.classList.toggle("current", !done && i === frames.length - 1);
    });
}

var addStationaryObjects = function() {
    //Function to add all non moving objects to scene

    //scene and objects
    var skybox, skyboxMaterial, ground, groundMaterial, water, waterMesh;
    var lane, laneMesh, laneMeshMat;
    var rampMesh, rampMeshMat;
    var island, islandMat;
    //alphas for testing
    var laneMeshAlpha = 0;
    var rampMeshAlpha = 0;
    var islandMeshAlpha = 0;
    var islandMatAlpha = 1; //leave at 1

    var planksTexture = new BABYLON.Texture("texture/planks.jpg", gameScene);

    // Skybox
    skybox = BABYLON.Mesh.CreateBox("skyBox", 1000.0, gameScene);
    skyboxMaterial = new BABYLON.StandardMaterial("skyBox", gameScene);
    skyboxMaterial.backFaceCulling = false;
    skyboxMaterial.reflectionTexture = new BABYLON.CubeTexture("texture/TropicalSunnyDay", gameScene);
    skyboxMaterial.reflectionTexture.coordinatesMode = BABYLON.Texture.SKYBOX_MODE;
    skyboxMaterial.diffuseColor = new BABYLON.Color3(0, 0, 0);
    skyboxMaterial.specularColor = new BABYLON.Color3(0, 0, 0);
    skyboxMaterial.disableLighting = true;
    skybox.material = skyboxMaterial;

    // Ground
    groundMaterial = new BABYLON.StandardMaterial("groundMaterial", gameScene);
    groundMaterial.diffuseTexture = new BABYLON.Texture("texture/ground.jpg", gameScene);
    groundMaterial.diffuseTexture.uScale = groundMaterial.diffuseTexture.vScale = 4;
    ground = BABYLON.Mesh.CreateGround("ground", 512, 512, 32, gameScene, false);
    ground.position.y = -1;
    ground.material = groundMaterial;

    // Water
    waterMesh = BABYLON.Mesh.CreateGround("waterMesh", 512, 512, 32, gameScene, false);
    water = new BABYLON.WaterMaterial("water", gameScene);
    water.bumpTexture = new BABYLON.Texture("texture/waterbump.png", gameScene);
    water.windForce = -45;
    water.waveHeight = .5;
    water.windDirection = new BABYLON.Vector2(0, 1);
    water.waterColor = new BABYLON.Color3(0.6, 0.0, 0.6);
    water.colorBlendFactor = 0.3;
    water.bumpHeight = 0.1;
    water.waveLength = 0.1;

    water.addToRenderList(ground);
    waterMesh.material = water;

    //lane mesh for collision
    laneMesh = BABYLON.MeshBuilder.CreateBox("laneMesh", { height: 10, width: 56, depth: 230 }, gameScene);
    laneMesh.position = new BABYLON.Vector3(0, 5.75, -105);
    laneMeshMat = new BABYLON.StandardMaterial(gameScene);
    laneMeshMat.alpha = laneMeshAlpha;
    laneMesh.material = laneMeshMat;
    //ramp mesh for collisions
    rampMesh = BABYLON.MeshBuilder.CreateBox("rampMesh", { height: 10, width: 56, depth: 70 }, gameScene);
    rampMesh.position = new BABYLON.Vector3(0, 7.5, -11);
    rampMesh.rotation.x = 31 * Math.PI / 40;
    rampMeshMat = new BABYLON.StandardMaterial(gameScene);
    rampMeshMat.alpha = rampMeshAlpha;
    rampMesh.material = rampMeshMat;

    //lane with ramp obj from blender
    // The exported lane references planks.jpg relative to the loader's root.
    BABYLON.SceneLoader.ImportMesh("Lane", "texture/", "../obj/lane.babylon", gameScene,
        function(newMeshes) {
            lane = newMeshes[0];
            lane.position = new BABYLON.Vector3(0, 3, -100);
            lane.scaling = new BABYLON.Vector3(30, 8, 120);
            var copyMat = laneMeshMat;
            copyMat.alpha = 1;
            copyMat.diffuseTexture = planksTexture;
            lane.material = copyMat;
        });

    //CREATE ISLAND FOR PINS
    //island for collision and bounce
    islandMesh = BABYLON.MeshBuilder.CreateBox("islandMesh", { height: 22, width: 70, depth: 70 }, gameScene);
    islandMesh.position = new BABYLON.Vector3(0, 0, 170);
    islandMeshMat = new BABYLON.StandardMaterial("islandMeshMat", gameScene);
    islandMeshMat.diffuseColor = new BABYLON.Color3(0, 1, 0);
    islandMeshMat.alpha = islandMeshAlpha;
    islandMesh.material = islandMeshMat;

    //island where pins pins sit on
    island = BABYLON.MeshBuilder.CreateBox("island", { height: 14, width: 70, depth: 70 }, gameScene);
    island.position = new BABYLON.Vector3(0, 0, 170);
    islandMat = new BABYLON.StandardMaterial("islandMat", gameScene);
    islandMat.alpha = islandMatAlpha;
    islandMat.diffuseTexture = planksTexture;
    island.material = islandMat;

    //physics imposters
    ground.physicsImpostor = new BABYLON.PhysicsImpostor(ground, BABYLON.PhysicsImpostor.BoxImpostor, { mass: 0, restitution: 0.0 }, gameScene);
    islandMesh.physicsImpostor = new BABYLON.PhysicsImpostor(islandMesh, BABYLON.PhysicsImpostor.BoxImpostor, { mass: 0, restitution: 0.0 }, gameScene);
    laneMesh.physicsImpostor = new BABYLON.PhysicsImpostor(laneMesh, BABYLON.PhysicsImpostor.BoxImpostor, { mass: 0, restitution: 0.0 }, gameScene);
    rampMesh.physicsImpostor = new BABYLON.PhysicsImpostor(rampMesh, BABYLON.PhysicsImpostor.BoxImpostor, { mass: 0, restitution: 0.0 }, gameScene);
};

function addGameLogic() {
    frames.splice(0, frames.length, []);
    const board = document.getElementById("scoreboard");
    const toggle = document.getElementById("score-toggle");
    board.hidden = true;
    toggle.setAttribute("aria-expanded", "false");
    toggle.lastElementChild.textContent = "Show scoreboard";
    toggle.hidden = false;
    toggle.onclick = () => {
        board.hidden = !board.hidden;
        toggle.setAttribute("aria-expanded", String(!board.hidden));
        toggle.lastElementChild.textContent = board.hidden ? "Show scoreboard" : "Hide scoreboard";
    };
    const keys = new Set();
    const controls = Menu.keys;
    const boost = document.getElementById("boost");
    const pause = document.getElementById("pause");
    const menu = document.getElementById("menu-open");
    menu.hidden = boost.hidden = false;
    let boostTime = 0;
    boost.onclick = () => {
        if (elapsed || done || pause.open) return;
        boostTime = 1.25;
        boost.disabled = true;
        boost.textContent = "Boost active";
        Menu.sound("boost");
    };
    const driving = { Accelerate: "w", Left: "a", Right: "d" };
    window.addEventListener("keydown", e => {
        if (pause.open || e.ctrlKey || e.altKey || e.metaKey) return;
        if (e.key === "Escape" && !done) {
            keys.clear();
            menu.click();
            return;
        }
        const key = e.key.toLowerCase();
        if (!Object.values(controls).includes(key)) return;
        e.preventDefault();
        if (e.repeat) return;
        if (key === controls.Scoreboard) toggle.click();
        if (key === controls.Boost) boost.click();
        for (const action in driving) {
            if (key === controls[action]) keys.add(driving[action]);
        }
    });
    window.addEventListener("keyup", e => {
        for (const action in driving) {
            if (e.key.toLowerCase() === controls[action]) keys.delete(driving[action]);
        }
    });
    window.addEventListener("blur", () => keys.clear());
    pause.onclose = () => keys.clear();
    const pins = [];
    let elapsed = 0, done = false;
    updateBoard();
    Promise.all([
        createVehicle(gameScene, carSelectNum),
        BABYLON.SceneLoader.ImportMeshAsync("Pin", "obj/", "pin.babylon", gameScene)
    ]).then(([vehicle, rack]) => {
        car = vehicle;
        const template = rack.meshes[0];
        template.scaling.setAll(5);
        template.setEnabled(false);

        function startRoll(reset) {
            if (reset) {
                pins.forEach(pin => pin.dispose());
                pins.length = 0;
                for (let row = 0; row < 4; row++) {
                    for (let col = 0; col <= row; col++) {
                        const pin = BABYLON.MeshBuilder.CreateCylinder("pinB" + (pins.length + 1),
                            { height: 30, diameterTop: 5, diameterBottom: 9, tessellation: 12 }, gameScene);
                        pin.position.set((col - row / 2) * 15, 26, 148 + row * 15);
                        pin.isVisible = false;
                        pin.physicsImpostor = new BABYLON.PhysicsImpostor(pin, BABYLON.PhysicsImpostor.CylinderImpostor, pinPHYSICS, gameScene);
                        template.clone("pin", pin).setEnabled(true);
                        pins.push(pin);
                    }
                }
            }
            elapsed = boostTime = 0;
            boost.disabled = false;
            boost.textContent = (controls.Boost === " " ? "Space" : controls.Boost.toUpperCase()) + " / Boost";
            carMesh = BABYLON.MeshBuilder.CreateSphere("carMesh", { diameter: 10 }, gameScene);
            carMesh.isVisible = false;
            carMesh.position.set(0, 18, -180);
            carMesh.physicsImpostor = new BABYLON.PhysicsImpostor(carMesh, BABYLON.PhysicsImpostor.SphereImpostor, carPHYSICS, gameScene);
            let hit = false;
            carMesh.physicsImpostor.registerOnPhysicsCollide(pins.map(pin => pin.physicsImpostor), () => {
                if (!hit) Menu.sound("pins");
                hit = true;
            });
            car.position.copyFrom(carMesh.position);
            cam.position.set(0, 40, -250);
            cam.lockedTarget = carMesh;
        }

        function finishRoll() {
            let count = 0;
            for (let i = pins.length - 1; i >= 0; i--) {
                if (Math.abs(pins[i].position.y - 26) > 1) {
                    pins.splice(i, 1)[0].dispose();
                    count++;
                }
            }
            const result = Bowling.recordRoll(frames, count, pins.length);
            done = result.done;
            updateBoard(done);
            if (done) {
                Menu.finish(playerName, Bowling.runningScore(frames), vehicleNames[carSelectNum]);
            } else {
                carMesh.dispose();
                startRoll(result.reset);
            }
        }

        startRoll(true);
        gameScene.executeWhenReady(() => document.getElementById("loading").hidden = true);
        gameScene.onBeforePhysicsObservable.add(() => {
            if (done || elapsed) return;
            const body = carMesh.physicsImpostor;
            const velocity = body.getLinearVelocity();
            Bowling.drive(velocity, carMesh.position.x, keys, step, boostTime > 0);
            if (boostTime > 0) {
                boostTime -= step;
                if (boostTime <= 0) boost.textContent = "Boost used";
            }
            body.setLinearVelocity(velocity);
        });
        gameScene.onAfterPhysicsObservable.add(() => {
            if (done) return;
            car.position.copyFrom(carMesh.position);
            if (!elapsed && car.position.z < 25 && car.position.y > 5) return;
            if (!elapsed) {
                boost.disabled = true;
                boost.textContent = "Airborne";
                cam.position.set(-45, 120, -20);
                cam.lockedTarget = islandMesh;
            }
            elapsed += step;
            if (elapsed >= 10) finishRoll();
        });
    });
}

var createGameScene = function() {

    garage.hidden = true;
    document.body.className = "playing";
    document.getElementById("loading").hidden = false;
    gameScene = new BABYLON.Scene(engine);

    //CREATE CAMERA & LIGHTING
    cam = new BABYLON.FreeCamera('cam', new BABYLON.Vector3(-125, 50, -125), gameScene); //left view
    //cam = new BABYLON.FreeCamera('cam', new BABYLON.Vector3(0, 50, -250), gameScene); //behind view
    //cam = new BABYLON.FreeCamera('cam', new BABYLON.Vector3(0, 45, -200), gameScene); //top view
    //cam = new BABYLON.ArcRotateCamera("cam", 3 * Math.PI / 2, Math.PI / 4, 100, BABYLON.Vector3.Zero(), gameScene); //ARCROTATE Camera
    cam.attachControl(canvas, true);

    light = new BABYLON.HemisphericLight("light1", new BABYLON.Vector3(0, 50, 0), gameScene);
    light.intensity = .7;

    //CREATE PHYSICS ENGINE
    var forceVector = new BABYLON.Vector3(0, -60, 0);
    var physicsPlugin = new BABYLON.CannonJSPlugin();
    gameScene.enablePhysics(forceVector, physicsPlugin);

    gameScene.getPhysicsEngine().setSubTimeStep(step * 1000);
    addStationaryObjects();
    addGameLogic();

    return gameScene;
};

var engine = new BABYLON.Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true, disableWebGL2Support: false });

BABYLON.SceneLoader.ShowLoadingScreen = false;
var activeScene = createMainMenuScene();

engine.runRenderLoop(function() {
    if (state === 2 && document.getElementById("pause").open) return;
    activeScene.render();
    if (state != currScene) {
        // All scenes share the canvas. Only the visible one should receive input.
        activeScene.detachControl();
        state = currScene;
        switch (currScene) {
            case 0:
                activeScene = createMainMenuScene();
                break;
            case 1:
                activeScene = createCarSelectScene();
                break;
            case 2:
                activeScene = createGameScene();
                break;
        }
    }
});

// Resize
window.addEventListener("resize", function() {
    engine.resize();
});
