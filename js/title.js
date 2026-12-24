// A self-contained attract scene. Its physics world never touches the score or lane.
function createTitleScene(engine) {
    const B = BABYLON, C = CANNON;
    const scene = new B.Scene(engine);
    scene.metadata = { needsFrame: true };
    scene.clearColor = new B.Color4(.018,.046,.105,1);
    const camera = new B.FreeCamera("title camera", new B.Vector3(-5,3.8,-19), scene);
    const fill = new B.HemisphericLight("house", B.Axis.Y, scene);
    fill.intensity = .87;
    fill.groundColor = new B.Color3(.2,.22,.35);
    const key = new B.DirectionalLight("key", new B.Vector3(-.45,-1,.6), scene);
    key.intensity = .94;
    const glow = new B.GlowLayer("tube lights", scene, { blurKernelSize: 36 });
    glow.intensity = .48;
    function finish(hex, lit = false) {
        const m = new B.StandardMaterial(hex,scene);
        m.diffuseColor = B.Color3.FromHexString(hex);
        m.specularColor.set(.12,.13,.16);
        if (lit) m.emissiveColor = m.diffuseColor;
        return m;
    }
    const navy = finish("#0C1932"), dark = finish("#080F1A"), chrome = finish("#8FA8BA");
    const orange = finish("#FF500B"), cream = finish("#FFF0C6"), glass = finish("#103350");
    const cyan = finish("#06E4F9",true), gold = finish("#FF6A16",true), lamp = finish("#FFE799",true);
    const porcelain = finish("#FAF7E9"), red = finish("#E52639");
    const wood = [finish("#99502F"),finish("#AB6138"),finish("#8E4930")];
    function place(mesh, mat, parent, x,y,z) {
        mesh.material = mat;
        mesh.parent = parent;
        mesh.position.set(x,y,z);
        return mesh;
    }
    function box(mat,parent,x,y,z,width,height,depth) {
        return place(B.MeshBuilder.CreateBox("panel",{width,height,depth},scene),mat,parent,x,y,z);
    }
    function cylinder(mat,parent,x,y,z,diameter,height) {
        return place(B.MeshBuilder.CreateCylinder("round",{diameter,height,tessellation:24},scene),mat,parent,x,y,z);
    }
    // The polished run-up sits between banks of illuminated lanes.
    for (let i=-26;i<=26;i++) box(wood[(i+27)%3],null,i*1.08,-.21,12,1.073,.42,88);
    box(navy,null,0,10,54,104,26,2);
    box(navy,null,0,15,10,104,1,100);
    for (const side of [-1,1]) {
        for (let i=0;i<3;i++) {
            const x = side*(10+i*9);
            box(dark,null,x,.05,13,1.2,.17,80);
            box(cyan,null,x,.15,13,.14,.06,80);
        }
        for (let i=0;i<7;i++) {
            const z = i*9;
            box(navy,null,side*26,7,z,1,14,2);
            box(gold,null,side*25.4,7,z,.2,13,.4);
            box(cyan,null,side*17,14,z,17,.25,.45);
        }
    }
    for (let i=-4;i<=4;i++) {
        box(dark,null,i*9,3.4,51,8.6,6.8,1);
        box(i%2?cyan:gold,null,i*9,6.6,50.4,8.3,.35,.3);
        for(let k=0;k<3;k++) box(i%2?gold:cyan,null,i*9+k*1.1-1,10,50,.54,3,.25).rotation.z=-.45;
    }
    for(let z=4;z<52;z+=9) {
        box(navy,null,0,12,z,42,1,1);
        box(cyan,null,0,11.48,z,40,.14,.22);
        for(const side of [-1,1]) box(gold,null,side*16,7,z,.22,10,.22).rotation.z=side*-.51;
    }
    const coupe = new B.TransformNode("drift coupe",scene);
    // Twin racing stripes, raked glass, bumpers and recessed grille.
    box(orange,coupe,0,1.64,0,6.2,1.78,10);
    box(dark,coupe,0,.87,0,6.35,.35,10.12);
    box(orange,coupe,0,2.57,2.95,6,.23,3.94);
    const cabin = box(glass,coupe,0,3.36,-.55,5.75,1.83,5.25);
    const coords = cabin.getVerticesData(B.VertexBuffer.PositionKind);
    for(let i=0;i<coords.length;i+=3) {
        if(coords[i+1]>0) {
            coords[i]*=.87;
            coords[i+2]=coords[i+2]*.64-.18;
        }
    }
    cabin.setVerticesData(B.VertexBuffer.PositionKind,coords);
    cabin.refreshBoundingInfo();
    box(orange,coupe,0,4.32,-.73,5.12,.18,3.54);
    box(dark,coupe,0,1.8,5.03,5.85,1.02,.14);
    box(chrome,coupe,0,1.16,5.16,6.3,.2,.22);
    for (let j=0;j<4;j++) box(chrome,coupe,0,1.54+j*.18,5.12,2.8,.056,.08);
    const wheels=[];
    for(const side of [-1,1]) {
        box(cream,coupe,side*.61,2.7,3.48,.75,.04,2.92);
        box(cream,coupe,side*.61,4.42,-.73,.75,.04,3.53);
        box(orange,coupe,side*2.7,3.34,-1.1,.18,1.92,.24).rotation.z=side*.19;
        box(orange,coupe,side*3.19,2.9,1.15,.72,.32,.48);
        box(cream,coupe,side*3.115,2.16,0,.05,.16,9.9);
        for(const mat of [chrome,lamp]) {
            const outer=mat===chrome;
            cylinder(mat,coupe,side*2.15,1.87,outer?5.13:5.24,outer?1.17:.91,.15).rotation.x=Math.PI/2;
        }
        for(const z of [-3.28,3.28]) {
            const wheel=new B.TransformNode("rolling wheel",scene);
            wheel.parent=coupe;
            wheel.position.set(side*3.08,1.22,z);
            wheels.push(wheel);
            for(const [mat,d,w] of [[dark,2.44,.98],[chrome,1.67,1.02],[navy,1.36,1.05],[orange,.5,1.14]]) {
                cylinder(mat,wheel,0,0,0,d,w).rotation.z=Math.PI/2;
            }
            for(let i=0;i<3;i++) box(chrome,wheel,side*.54,0,0,.06,1.46,.14).rotation.x=i*Math.PI/3;
        }
    }
    const shadowMat = finish("#060813");
    shadowMat.alpha=.62;
    const shadow=place(B.MeshBuilder.CreateDisc("contact",{radius:1},scene),shadowMat,coupe,0,.03,0);
    shadow.rotation.x=Math.PI/2;
    shadow.scaling.set(4.3,6.25,1);

    const world=new C.World();
    world.gravity.set(0,-25,0);
    world.defaultContactMaterial.restitution=.26;
    world.defaultContactMaterial.friction=.42;
    const ground=new C.Body({mass:0,shape:new C.Plane()});
    ground.quaternion.setFromAxisAngle(new C.Vec3(1,0,0),-Math.PI/2);
    world.addBody(ground);
    const bumper=new C.Body({mass:0,type:C.Body.KINEMATIC,shape:new C.Box(new C.Vec3(3.25,1,5.1))});
    world.addBody(bumper);
    const profile=[[0,0],[.47,0],[.67,.42],[.75,1.1],[.69,1.55],[.36,2.45],[.29,2.9],[.45,3.48],[.43,3.79],[.27,4.02],[0,4.12]];
    const pins=[];
    const size = 1.35;
    function addPin(x,z) {
        const root=new B.TransformNode("tenpin",scene);
        root.scaling.setAll(size);
        root.position.set(x,1.55*size,z);
        const shape=profile.map(([r,h])=>new B.Vector3(r,h-1.55,0));
        place(B.MeshBuilder.CreateLathe("pin",{shape,tessellation:16,sideOrientation:B.Mesh.DOUBLESIDE},scene),porcelain,root,0,0,0);
        for(const y of [1.03,1.27]) cylinder(red,root,0,y,0,y===1.03?.72:.64,.15);
        const body=new C.Body({mass:1,angularDamping:.32,linearDamping:.24});
        body.addShape(new C.Box(new C.Vec3(.42*size,.12*size,.42*size)),new C.Vec3(0,-1.43*size,0));
        body.addShape(new C.Sphere(.74*size),new C.Vec3(0,-.48*size,0));
        body.addShape(new C.Sphere(.45*size),new C.Vec3(0,2.07*size,0));
        body.position.set(x,1.55*size,z);
        world.addBody(body);
        root.rotationQuaternion=B.Quaternion.Identity();
        pins.push({root,body});
    }
    // The car approaches from positive Z. Center each row on the lane at X=0.
    const spacing = 3.6;
    for (let row = 0; row < 4; row++) {
        for (let i = 0; i <= row; i++) {
            addPin((i - row / 2) * spacing, 16 - row * spacing * Math.sqrt(3) / 2);
        }
    }

    const dt=1/120;
    let tick=0, debt=0;
    function pose(t) {
        const u=Math.min(1,t/2.45), remaining=(1-u)**1.55;
        return {x:1.3+12*remaining**2,z:32*remaining,yaw:Math.PI+.8+.32*Math.sin(u*Math.PI)-.52*remaining};
    }
    function advance() {
        const a=pose(tick*dt), b=pose(++tick*dt);
        bumper.position.set(a.x,1.5,a.z);
        bumper.quaternion.setFromAxisAngle(new C.Vec3(0,1,0),a.yaw);
        bumper.velocity.set((b.x-a.x)/dt,0,(b.z-a.z)/dt);
        bumper.angularVelocity.set(0,(b.yaw-a.yaw)/dt,0);
        world.step(dt);
        coupe.position.set(b.x,0,b.z);
        coupe.rotation.y=b.yaw;
        for(const wheel of wheels)wheel.rotation.x+=Math.hypot(b.x-a.x,b.z-a.z)/1.22;
    }
    const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
    let ready=false;
    scene.executeWhenReady(()=>{ready=true;});
    scene.onBeforeRenderObservable.add(()=>{
        const aspect=engine.getAspectRatio(camera);
        const portrait=aspect<1.2;
        camera.position.set(portrait?1:-5,5.3,-19);
        camera.setTarget(new B.Vector3(portrait?1:-5,portrait?-2:2,0));
        camera.fov=2*Math.atan(Math.max(.4,(portrait?.425:.62)/aspect));
        if(!ready)return;
        debt+=reduced?4:Math.min(.1,engine.getDeltaTime()/1000);
        while(debt>=dt && tick<420) { advance(); debt-=dt; }
        for(const {root,body} of pins) {
            const { position: p, quaternion: q } = body;
            root.position.set(p.x, p.y, p.z);
            root.rotationQuaternion.set(q.x, q.y, q.z, q.w);
        }
        if(tick===420)scene.metadata.needsFrame=false;
    });
    return scene;
}
