// Open garage.html through a local server to render and export the static garage.
// Camera and stage dimensions match the live preview; the car is not baked in.
const B = BABYLON;
const canvas = document.querySelector("canvas");
const engine = new B.Engine(canvas, true, { preserveDrawingBuffer: true });
engine.setSize(2400, 1000);
const scene = new B.Scene(engine);
const camera = new B.FreeCamera("garage", new B.Vector3(0, 7, -24.7), scene);
camera.setTarget(new B.Vector3(0, -1, 0));
camera.fov = 2 * Math.atan(.49);
const fill = new B.HemisphericLight("fill", B.Axis.Y, scene);
fill.intensity = 1.25;
const rim = new B.DirectionalLight("rim", new B.Vector3(1, -1, 1), scene);
rim.diffuse = new B.Color3(.35, .9, 1);
rim.intensity = .75;

function paint(hex, glow = 0) {
    const mat = new B.StandardMaterial(hex, scene);
    mat.diffuseColor = B.Color3.FromHexString(hex);
    mat.emissiveColor = mat.diffuseColor.scale(glow);
    mat.specularColor.set(.09,.09,.09);
    return mat;
}
const ink = paint("#0B1421"), steel = paint("#243649"), edge = paint("#506378");
const teal = paint("#14E9EA", .85), amber = paint("#FF681A", .55), cream = paint("#FFE6AC", .8);
const red = paint("#B92B26"), white = paint("#ECE2D4"), floor = paint("#253244");
const rubber = paint("#10141F"), maple = paint("#B16436"), black = paint("#030817");
const balls = ["#FF5031","#0999C1","#DB3C86","#FFAD15","#6946BA","#04C59C"].map(color => paint(color,.16));
function place(mesh, mat, x,y,z) {
    mesh.position.set(x,y,z);
    mesh.material = mat;
    return mesh;
}
function box(mat,x,y,z,width,height,depth) {
    return place(B.MeshBuilder.CreateBox("panel",{width,height,depth},scene),mat,x,y,z);
}
function disk(mat,x,y,z,diameter,height,tessellation=48) {
    return place(B.MeshBuilder.CreateCylinder("disc",{diameter,height,tessellation},scene),mat,x,y,z);
}
function ball(mat,x,y,z,d) {
    return place(B.MeshBuilder.CreateSphere("ball",{diameter:d,segments:8},scene),mat,x,y,z);
}
function ring(mat,x,y,z,diameter,thickness) {
    return place(B.MeshBuilder.CreateTorus("ring",{diameter,thickness,tessellation:72},scene),mat,x,y,z);
}
function pin(x,y,z,size) {
    const profile = [[0,0],[.32,0],[.49,.65],[.5,.95],[.25,1.7],[.19,2.1],[.31,2.55],[.26,2.76],[.14,2.88],[0,2.91]];
    const shape = profile.map(([r,h])=>new B.Vector3(r*size,h*size,0));
    place(B.MeshBuilder.CreateLathe("pin",{shape,tessellation:16,sideOrientation:B.Mesh.DOUBLESIDE},scene),white,x,y,z);
    for(const h of [1.87,2.09]) disk(red,x,y+h*size,z,.49*size,.105*size,16);
}

// Soft pools of contact shadow under the static props.
const shade = new B.DynamicTexture("falloff", 256, scene);
const brush = shade.getContext();
const fade = brush.createRadialGradient(128,128,0,128,128,128);
fade.addColorStop(0,"rgba(0,5,15,.95)");
fade.addColorStop(.55,"rgba(0,5,15,.68)");
fade.addColorStop(1,"rgba(0,5,15,0)");
brush.fillStyle = fade;
brush.fillRect(0,0,256,256);
shade.hasAlpha = true;
shade.update();
const shadow = paint("#FFFFFF");
shadow.diffuseTexture = shade;
shadow.useAlphaFromDiffuseTexture = true;
function pool(x,y,z,width,height) {
    place(B.MeshBuilder.CreateGround("contact",{width,height},scene),shadow,x,y,z);
}
pool(0,-5.78,0,26,26);
for(const side of [-1,1]) {
    pool(side*12,-5.77,2.6,7,7);
    pool(side*19,-5.76,2,11,6);
    pool(side*15,-5.78,8,18,9);
    for(let i=-2;i<=2;i++) pool(side*15+i*1.6,3.35,7.6,2,2);
}

// Recessed shutter, steel ribs and a backlit central bowling crest.
box(ink,0,7,15,122,34,1);
box(floor,0,-6.35,0,124,1,70);
for(let i=-24;i<=24;i++) box(steel,i*2.5,-5.84,0,.035,.02,65);
for(let i=-8;i<6;i++) box(steel,0,-5.84,i*2.5,120,.02,.035);
for(let i=0;i<26;i++) box(steel,0,-5.45+i*.84,14,21,.78,.6);
for(const side of [-1,1]) {
    for(const x of [10.8,23,33,44]) {
        box(steel,side*x,5,12,1.3,23,3);
        box(ink,side*x,5,10.4,.9,23,.22);
        box(teal,side*x,5,10.25,.16,19,.15);
    }
    for(const y of [4.8,5.45]) box(amber,side*31,y,13,40,.35,.35);
    for(const z of [0,8]) {
        box(ink,side*14,15,z,1,15,.4);
        disk(amber,side*14,8.9,z,3.6,.65,12);
        disk(cream,side*14,8.5,z,3.25,.24,12);
        disk(steel,side*14,9.6,z,1.6,.85,12);
    }
    box(teal,side*6.8,9.3,12,6,.18,.4);
    box(amber,side*6.8,8.75,12,4,.12,.4);
}
disk(ink,0,5.2,12.7,8.5,.4).rotation.x=Math.PI/2;
ring(teal,0,5.2,12.3,8,.18).rotation.x=Math.PI/2;
ring(amber,0,5.2,12.3,7.25,.09).rotation.x=Math.PI/2;
for(const side of [-1,1]) {
    pin(side*1.33,3.17,11.7,1.35);
    for(let i=0;i<3;i++)box(i===1?amber:teal,side*(6.6-i*.32),5.1+i*.68,12,3.8-i*.45,.25,.3);
}
pin(0,2.75,11,1.8);

// Three shelves of drilled bowling balls, spare pins and rolling tool cabinets.
for(const side of [-1,1]) {
    const x=side*15;
    box(black,x,-1,9,9.6,10,1);
    for(const offset of [-4.75,4.75]) box(edge,x+offset,-.9,7.9,.25,10,2.6);
    for(let row=0;row<3;row++) {
        const y=-4.95+row*2.72;
        box(steel,x,y,7.6,9.5,.36,2.9);
        box(row===1?amber:teal,x,y,6.1,9.6,.09,.1);
        for(let i=0;i<4;i++) {
            const bx=x+(i-1.5)*2.29, by=y+1.25;
            ball(balls[(i+row*2+(side>0?3:0))%6],bx,by,7.48,2.14);
            for(const [dx,dy] of [[-.18,.46],[.18,.46],[0,.1]]) {
                ball(black,bx+dx,by+dy,7.48-Math.sqrt(1.12-dx*dx-dy*dy),.21);
            }
        }
    }
    box(maple,x,3.15,7.6,10,.38,3);
    for(let i=-2;i<=2;i++)pin(x+i*1.6,3.35,7.6,1.16);
    const tx=side*19;
    box(red,tx,-3.05,2,6,5,3);
    box(ink,tx,-.45,2,6.3,.32,3.3);
    for(let i=0;i<5;i++){
        box(ink,tx,-1.1-i*.9,.44,5.5,.12,.13);
        box(edge,tx,-1.2-i*.9,.34,4,.13,.16);
    }
    for(let i=0;i<4;i++) {
        disk(rubber,side*12,-5.18+i*1.13,2.6,4.1,1.08,24);
        disk(ink,side*12,-4.63+i*1.13,2.6,2.4,.04,24);
    }
    for(let i=0;i<15;i++) {
        box(i%2?white:ink,side*(10.5+i*.9),-5.81,-4,.9,.03,.9);
        box(i%2?ink:white,side*(10.5+i*.9),-5.81,-4.9,.9,.03,.9);
    }
}
// Concentric turntable, perimeter lamps and radial joints.
disk(ink,0,-5.5,0,20,.7,96);
disk(teal,0,-5.29,0,20.05,.13,96);
disk(edge,0,-5.12,0,19.8,.2,96);
disk(steel,0,-5.025,0,18.4,.05,96);
ring(ink,0,-5,0,17.8,.11);
ring(amber,0,-5,0,15.9,.055);
for(let i=0;i<48;i++) {
    const a=i*Math.PI/24;
    const panel=box(i%4===0?cream:ink,Math.sin(a)*9.5,-5.008,Math.cos(a)*9.5,.14,.035,.5);
    panel.rotation.y=a;
}
const glow = new B.GlowLayer("neon",scene,{blurKernelSize:48});
glow.intensity=.52;
const save=document.querySelector("button");
scene.executeWhenReady(()=>{
    scene.render();
    scene.render();
    save.disabled=false;
    save.onclick=()=>{
        const link=document.createElement("a");
        link.download="garage-baked.png";
        link.href=canvas.toDataURL();
        link.click();
    };
});
