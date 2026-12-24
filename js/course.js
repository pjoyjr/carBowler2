// Keep the original launch plane, cutting its visible surface at the lane intersection.
function courseProfile() {
    const angle = 9 * Math.PI / 40;
    const top = 10.75;
    const lipZ = -11 + 35 * Math.cos(angle) - 5 * Math.sin(angle);
    const lipY = 7.5 + 35 * Math.sin(angle) + 5 * Math.cos(angle);
    const seam = lipZ - (lipY - top) / Math.tan(angle);
    return { top, angle, lipZ, lipY, seam };
}

function buildCourse(scene) {
    const { top, angle, lipZ, lipY, seam } = courseProfile();
    function finish(name, hex, glow = false) {
        const mat = new BABYLON.StandardMaterial(name, scene);
        mat.diffuseColor = BABYLON.Color3.FromHexString(hex);
        if (glow) mat.emissiveColor = mat.diffuseColor.scale(.75);
        return mat;
    }
    const frame = finish("powder coat", "#142942");
    const edge = finish("copper", "#FC7226");
    const light = finish("lane light", "#34EAE5", true);
    const ivory = finish("porcelain", "#FFF0CE");
    const coral = finish("sunset coral", "#FC4768", true);

    function surface(name, width, length) {
        const mat = finish(name, "#FFFFFF");
        const texture = new BABYLON.DynamicTexture(name, { width: 512, height: Math.round(512 * length / width) }, scene);
        const ctx = texture.getContext();
        const { height } = texture.getSize();
        const launch = name === "launch";
        ctx.fillStyle = launch ? "#15334b" : "#db8246";
        ctx.fillRect(0, 0, 512, height);
        for (let x = 0; x < 512; x += 16) {
            ctx.fillStyle = x % 48 ? "#ffffff10" : "#24163216";
            ctx.fillRect(x, 0, 15, height);
            for (let y = (x * 7) % 140; y < height; y += 140) {
                ctx.fillStyle = "#281f3526";
                ctx.fillRect(x, y, 16, 1);
            }
        }
        for (const x of [14, 468]) {
            ctx.fillStyle = "#0e2741";
            ctx.fillRect(x, 0, 30, height);
            ctx.fillStyle = "#ffc97c";
            ctx.fillRect(x+12, 0, 6, height);
        }
        if (name === "approach") {
            for (let i = 0; i < 32; i++) {
                ctx.fillStyle = i % 2 ? "#102842" : "#fff1cb";
                ctx.fillRect(i*16, height*.73, 16, 16);
                ctx.fillRect((i^1)*16, height*.73+16, 16, 16);
            }
            ctx.fillStyle = "#152c43";
            ctx.font = "italic 900 54px Arial";
            ctx.textAlign = "center";
            ctx.fillText("SUNSET BAY", 256, height*.68);
        }
        mat.diffuseTexture = texture;
        mat.specularColor.set(.24,.18,.12);
        texture.update();
        return mat;
    }

    function box(name, material, width, height, depth, x, y, z, parent) {
        const mesh = BABYLON.MeshBuilder.CreateBox(name, { width, height, depth }, scene);
        mesh.parent = parent;
        mesh.position.set(x, y, z);
        mesh.material = material;
        return mesh;
    }
    function solid(mesh) {
        mesh.physicsImpostor = new BABYLON.PhysicsImpostor(mesh, BABYLON.PhysicsImpostor.BoxImpostor,
            { mass: 0, restitution: 0 }, scene);
        return mesh;
    }

    function deck(name, width, length, y, z, slope) {
        const root = new BABYLON.TransformNode(name, scene);
        root.position.set(0, y, z);
        root.rotation.x = -slope;
        const boards = box("playing surface", surface(name, width, length), width, .5, length, 0, -.25, 0, root);
        // Map the artwork down the lane, independent of Babylon's box face orientation.
        const vertices = boards.getVerticesData(BABYLON.VertexBuffer.PositionKind);
        const uv = boards.getVerticesData(BABYLON.VertexBuffer.UVKind);
        for (let i = 0; i < vertices.length / 3; i++) {
            uv[i * 2] = .5 + vertices[i * 3] / width;
            uv[i * 2 + 1] = .5 + vertices[i * 3 + 2] / length;
        }
        boards.setVerticesData(BABYLON.VertexBuffer.UVKind, uv);
        box("chassis", frame, width + 3, 4, length, 0, -2.5, 0, root);
        for (const side of [-1, 1]) {
            box("rail", edge, 1.5, .55, length, side * (width / 2 + .75), -.275, 0, root);
            box("guide", light, .42, .06, length, side * (width / 2 - .8), 0, 0, root);
            box("accent", light, .08, .35, length, side * (width / 2 + 1.5), -2, 0, root);
        }
        // Miter the boards and trim along the angle bisector. A square cut
        // would leave a triangular opening beneath the driving surface.
        if (name !== "pin deck") {
            const end = slope ? -1 : 1;
            for (const mesh of root.getChildMeshes()) {
                const positions = mesh.getVerticesData(BABYLON.VertexBuffer.PositionKind);
                for (let i = 0; i < positions.length; i += 3) {
                    if (end * positions[i + 2] > 0) {
                        const y = mesh.position.y + positions[i + 1];
                        positions[i + 2] -= end * y * Math.tan(angle / 2);
                    }
                }
                mesh.setVerticesData(BABYLON.VertexBuffer.PositionKind, positions);
            }
        }
        return root;
    }

    const run = seam + 220;
    const rise = (lipZ - seam) / Math.cos(angle);
    const lane = deck("approach", 56, run, top, seam - run / 2, 0);
    const ramp = deck("launch", 56, rise, (top + lipY) / 2, (seam + lipZ) / 2, angle);
    const target = deck("pin deck", 70, 70, 11, 170, 0);
    for (const [root, width, length] of [[lane, 56, run], [target, 70, 70]]) {
        for (let z = -length/2 + 5; z < length/2; z += 28) {
            for (const side of [-1, 1]) {
                box("pier", frame, 4, 10, 4, side*(width/2-3), -9, z, root);
                box("tide stripe", coral, 4.2, 1, 4.2, side*(width/2-3), -7, z, root);
            }
        }
        box("fascia", edge, width + 3, .6, length + .1, 0, -3.8, 0, root);
        box("front light", light, width - 3, .45, .12, 0, -1.6, -length / 2, root);
    }
    for (const side of [-1, 1]) {
        for (let i = 0; i < 4; i++) {
            const z = -10 + i*7;
            const height = ramp.position.y + z*Math.sin(angle) - 3;
            const center = ramp.position.z + z*Math.cos(angle) + 2;
            box("trestle", frame, 3, height+2, 3, side*26, height/2-1, center);
            box("pier light", coral, .3, height-3, 1, side*27.55, height/2, center);
            box("launch chevron", i%2 ? light : coral, 18, .08, 1.6, side*8, .04, z, ramp).rotation.y = side*.46;
        }
        for (let z = -72; z < 100; z += 24) {
            box("marker post", frame, 1.6, 4, 1.6, side*29, 1, z, lane);
            box("marker light", light, 1.7, 1, 1.7, side*29, 3, z, lane);
        }
        for (const z of [-33,33]) {
            box("corner pylon", frame, 2, 9, 2, side*35, 2, z, target);
            box("beacon", coral, 2.1, 2, 2.1, side*35, 7, z, target);
        }
    }
    for (let row = 0; row < 4; row++) {
        for (let col = 0; col <= row; col++) {
            const spot = BABYLON.MeshBuilder.CreateTorus("pin spot", { diameter: 6, thickness: .3, tessellation: 32 }, scene);
            spot.parent = target;
            spot.position.set((col-row/2)*15, .02, -22+row*15);
            spot.material = ivory;
        }
    }
    for (let i = -3; i <= 3; i++) {
        box("aim dot", frame, 1.35, .05, 1.35, i * 6, .01, 15 - Math.abs(i) * 3, lane).rotation.y = Math.PI / 4;
    }

    // Keep the proven physics volumes buried under the matching top planes.
    function collider(name, width, height, depth, y, z, rotation = 0) {
        const mesh = box(name, frame, width, height, depth, 0, y, z, null);
        mesh.isVisible = false;
        mesh.rotation.x = rotation;
        return solid(mesh);
    }
    collider("laneMesh", 56, 10, 230, top - 5, -105);
    collider("rampMesh", 56, 10, 70, 7.5, -11, Math.PI - angle);
    return collider("islandMesh", 70, 22, 70, 0, 170);
}

if (typeof module !== "undefined") module.exports = { courseProfile };
