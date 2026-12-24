// Sunset Bay: one continuous sky and ocean, with a shared sun direction.
function buildSunsetBay(scene) {
    const B = BABYLON;
    const vertexSource = `
        precision highp float;
        attribute vec3 position;
        uniform mat4 worldViewProjection;
        uniform mat4 world;
        varying vec3 point;
        void main() {
            point = (world * vec4(position, 1.)).xyz;
            gl_Position = worldViewProjection * vec4(position, 1.);
        }`;
    const fragmentSource = `
        precision highp float;
        varying vec3 point;
        uniform vec3 eye;
        uniform float time;
        uniform float sea;
        float hash(vec2 p) {
            vec3 q = fract(vec3(p.xyx) * .1031);
            q += dot(q, q.yzx + 33.33);
            return fract((q.x + q.y) * q.z);
        }
        float noise(vec2 p) {
            vec2 i = floor(p), f = fract(p);
            f = f*f*(3.-2.*f);
            return mix(mix(hash(i), hash(i+vec2(1,0)), f.x),
                       mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
        }
        void main() {
            vec3 ray = normalize(point - eye);
            vec3 sun = normalize(vec3(.29, .117, 1.));
            vec3 peach = vec3(1., .58, .34);
            vec3 col;
            if (sea < .5) {
                float h = max(ray.y, 0.);
                col = mix(peach, vec3(.78,.31,.48), smoothstep(.01,.24,h));
                col = mix(col, vec3(.12,.09,.33), smoothstep(.16,.6,h));
                float d = distance(ray,sun);
                vec2 p = ray.xz / (h + .06) * vec2(1.6, 5.);
                float clouds = noise(p + time*.009)*.72 + noise(p*2.8)*.28;
                col = mix(col, vec3(1.,.72,.54), .42*smoothstep(.59,.78,clouds)*smoothstep(.03,.18,h));
                col += vec3(.42,.24,.06)*exp(-d*6.);
                col = mix(col, vec3(1.,.95,.68), 1.-smoothstep(.068,.070,d));
            } else {
                vec2 p = point.xz * vec2(.075,.48);
                float wave = noise(p + vec2(time*.45,time*.82))*.6
                           + noise(p*2.1 - vec2(.2,time*.9))*.4;
                float farWater = exp(-abs(ray.y)*5.);
                col = mix(vec3(.025,.14,.27), vec3(.035,.55,.61), wave);
                col = mix(col, vec3(.71,.36,.49), farWater*.88);
                float shine = abs(ray.x - sun.x + (wave-.5)*.32);
                float streak = (1.-smoothstep(.015,.18,shine))*smoothstep(.3,.7,ray.z);
                col = mix(col, vec3(1.,.62,.31), streak * smoothstep(.29,.66,wave));
                col += vec3(.28,.36,.34)*smoothstep(.69,.82,wave);
            }
            gl_FragColor = vec4(col,1.);
        }`;
    const sky = B.MeshBuilder.CreateSphere("sunset dome", { diameter: 6000, segments: 24 }, scene);
    sky.infiniteDistance = true;
    const sea = B.MeshBuilder.CreateGround("bay", { width: 5600, height: 5600 }, scene);
    let time = 0;
    scene.onBeforeRenderObservable.add(() => time += scene.getEngine().getDeltaTime() / 1000);
    for (const mesh of [sky, sea]) {
        const mat = new B.ShaderMaterial(mesh.name, scene, { vertexSource, fragmentSource }, {
            attributes: ["position"], uniforms: ["world", "worldViewProjection", "eye", "time", "sea"]
        });
        mat.backFaceCulling = false;
        mat.setFloat("sea", mesh === sea ? 1 : 0);
        mat.onBindObservable.add(() => {
            mat.getEffect().setVector3("eye", scene.activeCamera.position);
            mat.getEffect().setFloat("time", time);
        });
        mesh.material = mat;
        mesh.isPickable = false;
    }

    // An invisible floor catches misses just below the waterline.
    const floor = B.MeshBuilder.CreateBox("seabed", { width: 512, depth: 512, height: 1 }, scene);
    floor.position.y = -1.5;
    floor.isVisible = false;
    floor.physicsImpostor = new B.PhysicsImpostor(floor, B.PhysicsImpostor.BoxImpostor, { mass: 0 }, scene);

    // Merge static scenery by finish so the islands cost only a few draw calls.
    const batches = new Map();
    function place(mesh, color, x, y, z) {
        if (!batches.has(color)) batches.set(color, []);
        batches.get(color).push(mesh);
        mesh.position.set(x, y, z);
        return mesh;
    }
    function rock(x, z, radius, height, color) {
        const mesh = B.MeshBuilder.CreateIcoSphere("headland", { subdivisions: 2, flat: true }, scene);
        mesh.scaling.set(radius, height, radius * .65);
        mesh.rotation.y = x * .13;
        place(mesh, color, x, -2, z);
    }
    function palm(x, y, z, size) {
        const trunk = B.MeshBuilder.CreateCylinder("trunk", {
            height: size, diameterTop: size*.043, diameterBottom: size*.085, tessellation: 7
        }, scene);
        place(trunk, "#553645", x, y + size/2, z);
        for (let i = 0; i < 9; i++) {
            const angle = i * 2.4 + x;
            const leaf = B.MeshBuilder.CreateIcoSphere("frond", { subdivisions: 1 }, scene);
            leaf.scaling.set(size*.12, size*.045, size*.36);
            leaf.rotation.set(i % 2 ? .34 : -.27, angle, 0);
            place(leaf, i % 2 ? "#124653" : "#147066",
                x + Math.sin(angle)*size*.28, y + size*(i % 2 ? .92 : 1.06), z + Math.cos(angle)*size*.28);
        }
    }
    for (let i = 0; i < 42; i++) {
        const a = i * Math.PI / 21;
        const radius = 790 + 95 * Math.cos(i*3.7);
        const height = (58 + 75 * Math.abs(Math.sin(i*2.03))) * (1 - .75*Math.max(0, Math.cos(a-.28))**16);
        rock(Math.sin(a)*radius, Math.cos(a)*radius, 170, height, i%2 ? "#754570" : "#503C6B");
    }
    for (const side of [-1, 1]) {
        for (let i = 0; i < 5; i++) {
            const x = side * (118 + 52*Math.sin(i*4+side)), z = -150 + 112*i + side*22;
            rock(x, z, 43, 13, "#CB795A");
            rock(x, z, 33, 15, "#235465");
            palm(x, 12, z, 35 + 10*Math.sin(i));
            palm(x+15, 9, z-5, 25);
            palm(x-14, 9, z+4, 19);
        }
    }
    for (const [color, parts] of batches) {
        const mesh = B.Mesh.MergeMeshes(parts, true, true);
        const mat = new B.StandardMaterial(color, scene);
        mat.diffuseColor = B.Color3.FromHexString(color);
        mat.specularColor = B.Color3.Black();
        mat.emissiveColor = mat.diffuseColor.scale(.18);
        mesh.material = mat;
        mesh.isPickable = false;
        mesh.freezeWorldMatrix();
    }
}
