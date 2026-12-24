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
let islandMesh;

//physics info for pins and car
var pinPHYSICS = { mass: 5, restitution: 0.0 };
var carPHYSICS = { mass: 10, restitution: 0.0 };

const vehicleNames = ["Classic", "Pickup", "Racer"];

// Keep the small Blender exports in memory across the garage and gameplay scenes.
const modelSources = new Map();
function loadSource(name) {
    if (!modelSources.has(name)) {
        const request = fetch("obj/" + name.toLowerCase() + ".babylon")
            .then(response => {
                if (!response.ok) throw new Error("Cannot load " + name);
                return response.text();
            }).catch(() => {
                modelSources.delete(name);
                return null;
            });
        modelSources.set(name, request);
    }
    return modelSources.get(name);
}
loadSource("Car");
loadSource("Pin");

async function importModel(name, scene) {
    const source = await loadSource(name);
    if (!source) throw new Error("Cannot load " + name);
    return BABYLON.SceneLoader.ImportMeshAsync(name, "", "data:" + source, scene, null, ".babylon");
}

async function createVehicle(scene, index) {
    const root = new BABYLON.TransformNode(vehicleNames[index], scene);
    if (index === 0) {
        const model = await importModel("Car", scene);
        const classic = model.meshes[0];
        classic.parent = root;
        classic.scaling.set(3, 2, 5);
        classic.position.y = -1.7;
        const tire = paint("#151924"), alloy = paint("#D5E1E8"), cap = paint("#FF762C");
        root.metadata = { wheels: [] };
        for (const side of [-1, 1]) {
            for (const z of [-3.15, 3.15]) {
                const axle = new BABYLON.TransformNode("classic axle", scene);
                axle.parent = root;
                axle.position.set(side * 3, -3.5, z);
                root.metadata.wheels.push(axle);
                for (const [name, diameter, width, mat] of [
                    ["tire", 3, 1.25, tire], ["rim", 2, 1.32, alloy],
                    ["inset", 1.64, 1.36, tire], ["hub", .6, 1.48, cap]
                ]) {
                    const part = BABYLON.MeshBuilder.CreateCylinder(name, { diameter, height: width, tessellation: 32 }, scene);
                    part.parent = axle;
                    part.rotation.z = Math.PI / 2;
                    part.material = mat;
                }
                for (let i = 0; i < 3; i++) {
                    const spoke = BABYLON.MeshBuilder.CreateBox("spoke", { width: .08, height: 1.8, depth: .16 }, scene);
                    spoke.parent = axle;
                    spoke.position.x = side * .7;
                    spoke.rotation.x = i * Math.PI / 3;
                    spoke.material = alloy;
                }
            }
        }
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
    if (mainMenuScene) mainMenuScene.metadata.needsFrame = true;
    document.body.className = "title";
    if (!mainMenuScene) {
        mainMenuScene = createTitleScene(engine);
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
    const camera = new BABYLON.FreeCamera("garage", new BABYLON.Vector3(0, 7, -24.7), scene);
    camera.setTarget(new BABYLON.Vector3(0, -1, 0));
    const fill = new BABYLON.HemisphericLight("fill", BABYLON.Axis.Y, scene);
    fill.intensity = 1.25;
    const rim = new BABYLON.DirectionalLight("rim", new BABYLON.Vector3(1, -1, 1), scene);
    rim.diffuse = new BABYLON.Color3(.35, .9, 1);
    rim.intensity = .75;
    // Only the vehicle and its contact shadow are rendered live.
    const shadow = BABYLON.MeshBuilder.CreateGround("contact", { width: 10, height: 14 }, scene);
    shadow.position.y = -5.01;
    const shade = new BABYLON.DynamicTexture("contact falloff", 128, scene);
    const ctx = shade.getContext();
    const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, "rgba(0,5,14,.95)");
    gradient.addColorStop(.6, "rgba(0,5,14,.75)");
    gradient.addColorStop(1, "rgba(0,5,14,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);
    shade.hasAlpha = true;
    shade.update();
    shadow.material = new BABYLON.StandardMaterial("contact", scene);
    shadow.material.diffuseTexture = shade;
    shadow.material.useAlphaFromDiffuseTexture = true;
    const previews = [];
    const failed = new Set();
    function choose(offset) {
        carSelectNum = (carSelectNum + offset + vehicleNames.length) % vehicleNames.length;
        previews.forEach((model, i) => model.setEnabled(i === carSelectNum));
        document.getElementById("vehicle").textContent = vehicleNames[carSelectNum];
        document.getElementById("number").textContent = "0" + (carSelectNum + 1) + " / 03";
        race.disabled = !previews[carSelectNum] && !failed.has(carSelectNum);
        race.textContent = failed.has(carSelectNum) ? "Retry loading" : race.disabled ? "Loading…" : "Start game";
    }
    async function loadPreview(i) {
        failed.delete(i);
        choose(0);
        try {
            previews[i] = await createVehicle(scene, i);
            previews[i].rotation.y = Math.PI - .65;
        } catch (error) {
            failed.add(i);
            console.error(error);
        }
        choose(0);
    }
    vehicleNames.forEach((_, i) => loadPreview(i));
    scene.registerBeforeRender(() => {
        // The 2.4:1 bake fills the viewport until the car needs portrait clearance.
        const aspect = engine.getAspectRatio(camera);
        camera.fov = 2 * Math.atan(Math.max(.36 / aspect, .49 * Math.min(1, 2.4 / aspect)));
        const preview = previews[carSelectNum];
        if (preview && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
            preview.rotation.y += engine.getDeltaTime() * .00045;
        }
        if (preview) shadow.rotation.y = preview.rotation.y;
    });
    document.getElementById("previous").onclick = () => choose(-1);
    document.getElementById("next").onclick = () => choose(1);
    document.getElementById("back").onclick = () => currScene = 0;
    race.onclick = () => {
        if (failed.has(carSelectNum)) return loadPreview(carSelectNum);
        currScene = 2;
    };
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
        importModel("Pin", gameScene)
    ]).then(([vehicle, rack]) => {
        car = vehicle;
        const template = rack.meshes[0];
        // Blender's pin origin is near its neck. Fit the actual bounds to the collider.
        const bounds = template.getBoundingInfo().boundingBox;
        template.scaling.setAll(15 / bounds.extendSize.y);
        template.position.copyFrom(bounds.center.multiply(template.scaling).negate());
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
            car.rotation.x = 0;
            car.position.copyFrom(carMesh.position);
            cam.position.set(0, 40, -250);
            cam.lockedTarget = new BABYLON.Vector3(0, 24, -155);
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
            if (!elapsed) {
                const pos = carMesh.position;
                cam.position.set(pos.x * .58, 40 + Math.max(0, pos.y - 16) * .55, pos.z - 70);
                cam.lockedTarget.set(pos.x * .78, pos.y + 8, pos.z + 25);
            }
            const distance = carMesh.position.z - car.position.z;
            for (const axle of car.metadata?.wheels || []) axle.rotation.x += distance / 1.5;
            car.position.copyFrom(carMesh.position);
            const velocity = carMesh.physicsImpostor.getLinearVelocity();
            const pitch = car.position.z > -19 && car.position.z < 135 && velocity.z > 5
                ? -Math.atan2(velocity.y, velocity.z) : 0;
            car.rotation.x += (pitch - car.rotation.x) * .12;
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
    }).catch(error => {
        console.error(error);
        const loading = document.getElementById("loading");
        loading.textContent = "Could not load the lane. Click to retry.";
        loading.onclick = () => location.reload();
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
    cam.maxZ = 5000;
    light.intensity = .88;
    light.groundColor = new BABYLON.Color3(.28, .32, .48);
    const sun = new BABYLON.DirectionalLight("golden hour", new BABYLON.Vector3(-.3, -.6, -1), gameScene);
    sun.diffuse = new BABYLON.Color3(1, .68, .4);
    sun.intensity = .65;

    //CREATE PHYSICS ENGINE
    var forceVector = new BABYLON.Vector3(0, -60, 0);
    var physicsPlugin = new BABYLON.CannonJSPlugin();
    gameScene.enablePhysics(forceVector, physicsPlugin);

    gameScene.getPhysicsEngine().setSubTimeStep(step * 1000);
    buildSunsetBay(gameScene);
    islandMesh = buildCourse(gameScene);
    addGameLogic();

    return gameScene;
};

var engine = new BABYLON.Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true, disableWebGL2Support: false });

BABYLON.SceneLoader.ShowLoadingScreen = false;
var activeScene = createMainMenuScene();

engine.runRenderLoop(function() {
    if (state === 2 && document.getElementById("pause").open) return;
    if (activeScene !== mainMenuScene || mainMenuScene.metadata.needsFrame) activeScene.render();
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
    mainMenuScene.metadata.needsFrame = true;
});
