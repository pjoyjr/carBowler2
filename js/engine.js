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
var bgLayer, playBtn, nextBtn, prevBtn, selectBtn, cam, light;
var car1Angle = 210,
    car2Angle = 330,
    car3Angle = 90,
    radius = 2.5;

//temp objs for car select
var pill, cube, cone;
var carsArray = [pill, cube, cone];

var car, carMesh;

const step = 1 / 120;
const maxSpeed = 88;
const frames = [[]];
let islandMesh, islandMeshMat;

//physics info for pins and car
var pinPHYSICS = { mass: 5, restitution: 0.0 };
var carPHYSICS = { mass: 10, restitution: 0.0 };

var degToRadians = function(degrees) {
    var radians = degrees * Math.PI / 180;
    return radians;
};

var rotateCarSelectionPrev = function() {
    car1Angle += 120;
    car2Angle += 120;
    car3Angle += 120;
    carSelectNum = (carSelectNum - 1) % 3;

    cube.position.x = Math.cos(degToRadians(car1Angle)) * radius;
    cube.position.z = Math.sin(degToRadians(car1Angle)) * radius - 1;
    cone.position.x = Math.cos(degToRadians(car2Angle)) * radius;
    cone.position.z = Math.sin(degToRadians(car2Angle)) * radius - 1;
    pill.position.x = Math.cos(degToRadians(car3Angle)) * radius;
    pill.position.z = Math.sin(degToRadians(car3Angle)) * radius - 1;
};

var rotateCarSelectionNext = function() {
    car1Angle -= 120;
    car2Angle -= 120;
    car3Angle -= 120;
    carSelectNum = (carSelectNum + 1) % 3;

    cube.position.x = Math.cos(degToRadians(car1Angle)) * radius;
    cube.position.z = Math.sin(degToRadians(car1Angle)) * radius - 1;
    cone.position.x = Math.cos(degToRadians(car2Angle)) * radius;
    cone.position.z = Math.sin(degToRadians(car2Angle)) * radius - 1;
    pill.position.x = Math.cos(degToRadians(car3Angle)) * radius;
    pill.position.z = Math.sin(degToRadians(car3Angle)) * radius - 1;
};

var formatBtn = function(button) {
    button.width = "35%";
    button.height = "10%";
    button.color = "white";
    button.alpha = .8;
    button.cornerRadius = 20;
    button.background = "blue";
    button.fontSize = "50px";
    button.children[0].color = "white";
};

var createMainMenuScene = function() {
    mainMenuScene = new BABYLON.Scene(engine);
    mainMenuScene.createDefaultCameraOrLight(true, true, true);

    bgLayer = new BABYLON.Layer('', 'texture/bg.png', mainMenuScene, true);

    mainMenuGUI = BABYLON.GUI.AdvancedDynamicTexture.CreateFullscreenUI("UI", true, mainMenuScene);
    playBtn = BABYLON.GUI.Button.CreateSimpleButton("playBtn", "Play!");
    formatBtn(playBtn);
    playBtn.top = "42%";
    playBtn.onPointerUpObservable.add(function() {
        currScene = 1;
    });
    mainMenuGUI.addControl(playBtn);

    return mainMenuScene;
};

var createCarSelectScene = function() {
    carSelectScene = new BABYLON.Scene(engine);

    carSelectScene.clearColor = BABYLON.Color3.Purple();
    cam = new BABYLON.FreeCamera("cam", new BABYLON.Vector3(0, 10, 2), carSelectScene);
    cam.lockedTarget = BABYLON.Vector3.Zero();
    cam.attachControl(canvas, true);
    light = new BABYLON.HemisphericLight("light", new BABYLON.Vector3(0, 1, 0), carSelectScene);

    cube = BABYLON.MeshBuilder.CreateBox("cube", { size: 2 }, carSelectScene);
    cone = BABYLON.MeshBuilder.CreateCylinder("cone", { diameterTop: .25, height: 1, tessellation: 24 }, carSelectScene);
    pill = BABYLON.MeshBuilder.CreateCapsule('pill', { radius: 0.5, height: 2 }, carSelectScene)
    cube.position.x = Math.cos(degToRadians(car1Angle)) * radius;
    cube.position.z = Math.sin(degToRadians(car1Angle)) * radius - 1;
    cone.position.x = Math.cos(degToRadians(car2Angle)) * radius;
    cone.position.z = Math.sin(degToRadians(car2Angle)) * radius - 1;
    cone.rotation.x = 90;
    cone.rotation.z = 90;
    pill.position.x = Math.cos(degToRadians(car3Angle)) * radius;
    pill.position.z = Math.sin(degToRadians(car3Angle)) * radius - 1;
    pill.rotation.x = 90;
    pill.rotation.z = -90;

    carSelectScene.registerBeforeRender(function() {
        cube.rotation.y += .005;
        cone.rotation.y += .005;
        pill.rotation.y += .005;
    });

    carSelectGUI = BABYLON.GUI.AdvancedDynamicTexture.CreateFullscreenUI("UI", true, carSelectScene);
    nextBtn = BABYLON.GUI.Button.CreateSimpleButton("nextBtn", ">");
    prevBtn = BABYLON.GUI.Button.CreateSimpleButton("prevBtn", "<");
    selectBtn = BABYLON.GUI.Button.CreateSimpleButton("selectBtn", "Select");
    backBtn = BABYLON.GUI.Button.CreateSimpleButton("backBtn", "<");
    formatBtn(nextBtn);
    formatBtn(prevBtn);
    nextBtn.width = "10%";
    nextBtn.top = "20%";
    nextBtn.left = "30%";
    prevBtn.width = "10%";
    prevBtn.top = "20%";
    prevBtn.left = "-30%";
    formatBtn(selectBtn);
    selectBtn.top = "42%";
    formatBtn(backBtn);
    backBtn.top = "-42%";
    backBtn.left = "-42%";
    backBtn.width = "15%";

    prevBtn.onPointerUpObservable.add(function() {
        rotateCarSelectionPrev();
    });

    nextBtn.onPointerUpObservable.add(function() {
        rotateCarSelectionNext();
    });

    backBtn.onPointerUpObservable.add(function() {
        currScene = 0;
    });

    selectBtn.onPointerUpObservable.add(function() {
        currScene = 2;
    });

    carSelectGUI.addControl(nextBtn);
    carSelectGUI.addControl(prevBtn);
    carSelectGUI.addControl(selectBtn);
    carSelectGUI.addControl(backBtn);

    return carSelectScene;
};

// Count rolls immediately, including any strike/spare bonuses earned so far.
function runningScore(frames) {
    return frames.reduce((total, rolls, i) => {
        const bonus = i === 9 ? 0 : rolls[0] === 10 ? 2 : rolls[0] + rolls[1] === 10 ? 1 : 0;
        const following = frames.slice(i + 1, i + 3).flat();
        return total + rolls.concat(following.slice(0, bonus)).reduce((sum, n) => sum + n, 0);
    }, 0);
}

function updateBoard(done = false) {
    const board = document.getElementById("scoreboard");
    const rolls = frames[frames.length - 1];
    const status = done ? "Final" : "Frame " + frames.length + " | Roll " + (rolls.length + 1);
    board.firstElementChild.textContent = status + "    |    Score: " + runningScore(frames);
    const cells = board.lastElementChild.children;
    Array.from(cells).forEach((cell, i) => {
        const rolls = frames[i] || [];
        const marks = rolls.map((n, j) => {
            const second = j === 1 && rolls[0] !== 10 || j === 2 && rolls[0] === 10 && rolls[1] !== 10;
            if (second && rolls[j - 1] + n === 10) return "/";
            return n === 10 ? "X" : n || "-";
        });
        if (i < 9 && rolls[0] === 10) marks.unshift("-");
        cell.textContent = marks.join(" | ");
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
    BABYLON.SceneLoader.ImportMesh("Lane", "obj/", "lane.babylon", gameScene,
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
    window.addEventListener("keydown", e => {
        if (!e.repeat && !e.ctrlKey && !e.altKey && !e.metaKey && e.key.toLowerCase() === "f") toggle.click();
    });
    const keys = new Set();
    window.addEventListener("keydown", e => keys.add(e.key.toLowerCase()));
    window.addEventListener("keyup", e => keys.delete(e.key.toLowerCase()));
    window.addEventListener("blur", () => keys.clear());
    const pins = [];
    let elapsed = 0, done = false;
    updateBoard();
    Promise.all(["Car", "Pin"].map(name =>
        BABYLON.SceneLoader.ImportMeshAsync(name, "obj/", name.toLowerCase() + ".babylon", gameScene)
    )).then(([vehicle, rack]) => {
        car = vehicle.meshes[0];
        car.scaling.set(3, 3, 5);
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
            elapsed = 0;
            carMesh = BABYLON.MeshBuilder.CreateSphere("carMesh", { diameter: 10 }, gameScene);
            carMesh.isVisible = false;
            carMesh.position.set(0, 18, -180);
            carMesh.physicsImpostor = new BABYLON.PhysicsImpostor(carMesh, BABYLON.PhysicsImpostor.SphereImpostor, carPHYSICS, gameScene);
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
            const rolls = frames[frames.length - 1];
            rolls.push(count);
            let reset = !pins.length;
            if (frames.length === 10) {
                done = rolls.length === 3 || (rolls.length === 2 && rolls[0] + rolls[1] < 10);
            } else if (reset || rolls.length === 2) {
                frames.push([]);
                reset = true;
            }
            updateBoard(done);
            if (!done) {
                carMesh.dispose();
                startRoll(reset);
            }
        }

        startRoll(true);
        gameScene.onBeforePhysicsObservable.add(() => {
            if (done || elapsed) return;
            const body = carMesh.physicsImpostor;
            const velocity = body.getLinearVelocity();
            if (keys.has("w")) velocity.z = Math.min(maxSpeed, velocity.z + 90 * step);
            const direction = Number(keys.has("d")) - Number(keys.has("a"));
            const x = carMesh.position.x;
            velocity.x = (Math.max(-26, Math.min(26, x + direction * 45 * step)) - x) / step;
            body.setLinearVelocity(velocity);
        });
        gameScene.onAfterPhysicsObservable.add(() => {
            if (done) return;
            car.position.copyFrom(carMesh.position);
            if (!elapsed && car.position.z < 25 && car.position.y > 5) return;
            if (!elapsed) {
                cam.position.set(-45, 120, -20);
                cam.lockedTarget = islandMesh;
            }
            elapsed += step;
            if (elapsed >= 10) finishRoll();
        });
    });
}

var createGameScene = function() {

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

var activeScene = createMainMenuScene();

engine.runRenderLoop(function() {
    activeScene.render();
    if (state != currScene) {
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
