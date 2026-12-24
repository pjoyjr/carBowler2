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
    const wood = finish("lacquered maple", "#FFF0CE");
    wood.diffuseTexture = new BABYLON.Texture("texture/planks.jpg", scene);
    wood.specularColor.set(.25, .22, .16);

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

    // Each segment uses local Y=0 at the driving surface. Match the wood grain
    // scale across the seam instead of stretching a separate texture per piece.
    function deck(name, width, length, y, z, slope, offset) {
        const root = new BABYLON.TransformNode(name, scene);
        root.position.set(0, y, z);
        root.rotation.x = -slope;
        const maple = wood.clone(name + " maple");
        maple.diffuseTexture.uScale = width / 56;
        maple.diffuseTexture.vScale = length / 56;
        maple.diffuseTexture.vOffset = offset / 56;
        box("maple", maple, width, .5, length, 0, -.25, 0, root);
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
    const lane = deck("approach", 56, run, top, seam - run / 2, 0, 0);
    const ramp = deck("launch", 56, rise, (top + lipY) / 2, (seam + lipZ) / 2, angle, run);
    const target = deck("pin deck", 70, 70, 11, 170, 0, 0);
    for (const [root, width, length] of [[lane, 56, run], [target, 70, 70]]) {
        box("foundation", frame, width - 2, 9, length - 2, 0, -9, 0, root);
        box("fascia", edge, width + 3, .6, length + .1, 0, -3.8, 0, root);
        box("front light", light, width - 3, .45, .12, 0, -1.6, -length / 2, root);
    }
    for (const side of [-1, 1]) {
        for (const z of [-4, 5]) {
            const height = ramp.position.y + z * Math.sin(angle) - 4;
            box("launch support", frame, 3, height, 3, side * 24, height / 2, ramp.position.z + z * Math.cos(angle));
        }
        for (const z of [-7, 0, 7]) {
            box("launch chevron", edge, 12, .06, 1.3, side * 5, .02, z, ramp).rotation.y = side * .46;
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
