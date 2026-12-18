import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { io } from 'socket.io-client';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import './style.css';

const mount = document.querySelector('#game');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x91bad0);
scene.fog = new THREE.Fog(0x91bad0, 75, 260);
const camera = new THREE.PerspectiveCamera(66, innerWidth/innerHeight, .1, 500);
const renderer = new THREE.WebGLRenderer({antialias:true, powerPreference:'high-performance'});
renderer.setSize(innerWidth,innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
mount.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xd8efff,0x4b5148,1.8));
const sun = new THREE.DirectionalLight(0xffe5c0,2.7);
sun.position.set(-55,85,40); sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);
sun.shadow.camera.left=-100; sun.shadow.camera.right=100; sun.shadow.camera.top=100; sun.shadow.camera.bottom=-100;
scene.add(sun);

const world = new CANNON.World({gravity:new CANNON.Vec3(0,-9.82,0)});
world.broadphase = new CANNON.SAPBroadphase(world);
world.allowSleep = true;
const matGround = new CANNON.Material('ground');
const matPlayer = new CANNON.Material('player');
world.addContactMaterial(new CANNON.ContactMaterial(matGround,matPlayer,{friction:.0,restitution:0}));

const mats = {};
function material(color, roughness=.8, metalness=0){
  const key=[color,roughness,metalness].join(':');
  return mats[key] ||= new THREE.MeshStandardMaterial({color,roughness,metalness});
}
function boxMesh(w,h,d,color,x,y,z,cast=true){
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material(color));
  m.position.set(x,y,z); m.castShadow=cast; m.receiveShadow=true; scene.add(m); return m;
}
function addStaticBox(x,y,z,w,h,d){
  const b=new CANNON.Body({mass:0,shape:new CANNON.Box(new CANNON.Vec3(w/2,h/2,d/2)),position:new CANNON.Vec3(x,y,z),material:matGround});
  world.addBody(b); return b;
}

// Ground, blocks and a street grid.
const ground=new THREE.Mesh(new THREE.PlaneGeometry(420,420),material(0x557b5d));
ground.rotation.x=-Math.PI/2; ground.receiveShadow=true; scene.add(ground);
const groundBody=new CANNON.Body({mass:0,shape:new CANNON.Plane(),material:matGround});
groundBody.quaternion.setFromEuler(-Math.PI/2,0,0); world.addBody(groundBody);

function road(x,z,w,d){
  const r=new THREE.Mesh(new THREE.PlaneGeometry(w,d),material(0x343d43,.95));
  r.rotation.x=-Math.PI/2; r.position.set(x,.025,z); r.receiveShadow=true; scene.add(r);
}
for(let i=-2;i<=2;i++){road(i*48,0,13,390);road(0,i*48,390,13);}
for(let x=-96;x<=96;x+=48) for(let z=-96;z<=96;z+=48){
  // Crosswalk markings
  for(let k=-3;k<=3;k++){
    const stripe=boxMesh(.65,.025,4,0xe8e0c9,x+k*1.15,.045,z);
  }
}
// sidewalks
for(let x=-96;x<=96;x+=48) for(let z=-96;z<=96;z+=48){
  for(const s of [-1,1]){
    const curb=boxMesh(16,.22,2,0xb9b8ad,x+s*15,.11,z+15,false);
  }
}

const buildingDefs=[];
const palette=[0xb7a18e,0x9aabb3,0xc7bda7,0x8fa69d,0xa88f91,0xc3c8c4,0x9a9cae,0xd0b08b];
function makeBuilding(x,z,w,d,h,color,idx){
  const group=new THREE.Group(); scene.add(group);
  const body=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material(color,.85));
  body.position.y=h/2; body.castShadow=true; body.receiveShadow=true; group.add(body);
  const roof=new THREE.Mesh(new THREE.BoxGeometry(w+.5,.45,d+.5),material(0x343d43));
  roof.position.y=h+.2; roof.castShadow=true; group.add(roof);
  // windows, facade detail
  const windowMat=new THREE.MeshStandardMaterial({color:0x8fc3d4,roughness:.25,metalness:.2,emissive:0x10242b});
  const floors=Math.max(1,Math.floor((h-1.5)/3.2));
  for(let floor=0;floor<floors;floor++) for(let side of [-1,1]){
    for(let col=-1;col<=1;col++){
      const win=new THREE.Mesh(new THREE.BoxGeometry(1.35,1.35,.09),windowMat);
      win.position.set(col*w*.27,2+floor*3.2,side*(d/2+.055)); group.add(win);
    }
  }
  const door=new THREE.Mesh(new THREE.BoxGeometry(1.5,2.5,.12),material(0x49362a));
  door.position.set(0,1.25,d/2+.08); group.add(door);
  const sign=boxMesh(w*.65,.55,.16,[0x243b4b,0x4c3434,0x354c3c][idx%3],x,h+1,z+d/2+.15,false);
  sign.parent.remove(sign); group.add(sign); sign.position.set(0,h+1,d/2+.15);
  group.position.set(x,0,z);
  // Collision walls (four solid sides with a doorway gap at the front).
  addStaticBox(x,h/2,z-d/2,w,h,d*.12);
  addStaticBox(x-w/2,h/2,z,w*.12,h,d);
  addStaticBox(x+w/2,h/2,z,w*.12,h,d);
  addStaticBox(x-w*.28,h/2,z+d/2,w*.44,h,.18);
  addStaticBox(x+w*.28,h/2,z+d/2,w*.44,h,.18);
  addStaticBox(x,h+.15,z,w,.3,d);
  buildingDefs.push({x,z,w,d,h,group,doorX:x,doorZ:z+d/2+2,name:['Loft House','Corner Cafe','City Apartment','Studio Home','Market House'][idx%5]});
}
// City blocks around roads, leaving intersections open.
let idx=0;
for(let gx=-2;gx<=2;gx++) for(let gz=-2;gz<=2;gz++){
  for(let sx of [-1,1]) for(let sz of [-1,1]){
    const x=gx*48+sx*15, z=gz*48+sz*15;
    if(Math.abs(x)<20 && Math.abs(z)<20) continue;
    const w=10+(idx%3)*2, d=10+((idx+1)%3)*2, h=9+(idx%5)*3;
    makeBuilding(x,z,w,d,h,palette[idx%palette.length],idx++);
  }
}
// Park in the central block
const park=new THREE.Mesh(new THREE.PlaneGeometry(25,25),material(0x477b4e));
park.rotation.x=-Math.PI/2;park.position.set(0,.04,0);scene.add(park);
for(let i=0;i<12;i++){
  const x=(Math.random()-.5)*20,z=(Math.random()-.5)*20;
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.18,.25,2.4,8),material(0x755139));trunk.position.set(x,1.2,z);trunk.castShadow=true;scene.add(trunk);
  const crown=new THREE.Mesh(new THREE.SphereGeometry(1.6,12,10),material(0x286541));crown.position.set(x,3,z);crown.castShadow=true;scene.add(crown);
}

// Player model with separate limbs and simple walk animation.

const gltfLoader = new GLTFLoader();
const characterAssets = {
  male: `${import.meta.env.BASE_URL}models/male-adult-01.glb`,
  female: `${import.meta.env.BASE_URL}models/female-adult-03.glb`
};
const loadedModels = new Map();
const activeMixers = new Set();

function makeFallbackCharacter(color=0x273f64){
  const root=new THREE.Group();
  const skin=material(0xc88f70), shirt=material(color), pants=material(0x242b36), hair=material(0x171719);
  const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.39,.68,5,10),shirt);torso.position.y=1.34;torso.castShadow=true;root.add(torso);
  const neck=new THREE.Mesh(new THREE.CylinderGeometry(.12,.14,.2,10),skin);neck.position.y=1.9;root.add(neck);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.31,18,14),skin);head.position.y=2.18;head.castShadow=true;root.add(head);
  const haircap=new THREE.Mesh(new THREE.SphereGeometry(.325,16,8,0,Math.PI*2,0,Math.PI*.56),hair);haircap.position.y=2.28;root.add(haircap);
  const eyes=material(0x171c22);
  for(let side of [-1,1]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.035,8,6),eyes);eye.position.set(side*.105,2.2,.285);root.add(eye);}
  const limbs=[];
  for(let side of [-1,1]){
    const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.115,.58,4,8),skin);arm.position.set(side*.49,1.36,0);arm.rotation.z=side*.12;root.add(arm);
    const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.145,.65,4,8),pants);leg.position.set(side*.2,.53,0);root.add(leg);limbs.push({arm,leg,side});
  }
  root.userData={limbs,torso,isFallback:true};
  return root;
}
function pickClip(clips, words){
  return clips.find(c=>words.some(w=>c.name.toLowerCase().includes(w)));
}
async function getCharacterAsset(gender){
  if(!loadedModels.has(gender)){
    const promise=gltfLoader.loadAsync(characterAssets[gender]).then(gltf=>gltf).catch(err=>{
      console.warn(`Could not load ${gender} GLB`,err);
      return null;
    });
    loadedModels.set(gender,promise);
  }
  return loadedModels.get(gender);
}
function makeCharacter(gender='male', color=0x273f64){
  const root=new THREE.Group();
  root.userData.gender=gender;
  root.userData.fallback=makeFallbackCharacter(color);
  root.add(root.userData.fallback);
  getCharacterAsset(gender).then(gltf=>{
    if(!gltf || !root.parent) return;
    const model=cloneSkinned(gltf.scene);
    model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.material){o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone();}}});
    const bounds=new THREE.Box3().setFromObject(model);
    const height=Math.max(.01,bounds.max.y-bounds.min.y);
    model.scale.setScalar(1.78/height);
    const scaledBounds=new THREE.Box3().setFromObject(model);
    model.position.y-=scaledBounds.min.y;
    root.remove(root.userData.fallback);
    root.add(model);
    root.userData.model=model;
    root.userData.isFallback=false;
    if(gltf.animations?.length){
      const mixer=new THREE.AnimationMixer(model);
      const clips=gltf.animations;
      const idle=pickClip(clips,['idle','stand','breath']) || clips[0];
      const walk=pickClip(clips,['walk']);
      const run=pickClip(clips,['run','jog']) || walk || idle;
      root.userData.animationActions={};
      for(const [name,clip] of Object.entries({idle,walk,run})){
        if(clip) root.userData.animationActions[name]=mixer.clipAction(clip);
      }
      root.userData.mixer=mixer;
      if(idle){root.userData.animationActions.idle?.play();activeMixers.add(root);}
    }
    toast(`${gender==='male'?'Male':'Female'} character loaded.`);
  });
  return root;
}
function setCharacterMotion(root, motion){
  if(root.userData.mixer){
    const actions=root.userData.animationActions||{};
    const next=actions[motion]||actions.idle;
    if(next && root.userData.currentAction!==next){
      Object.values(actions).forEach(a=>{if(a!==next)a.fadeOut(.18);});
      next.reset().fadeIn(.18).play();
      root.userData.currentAction=next;
    }
  } else {
    const fallback=root.userData.fallback || (root.userData.isFallback?root:null);
    if(fallback?.userData?.limbs){
      const swing=motion==='idle'?0:Math.sin(performance.now()*.012)*(motion==='run'?.85:.55);
      for(const l of fallback.userData.limbs){l.leg.rotation.x=swing*l.side;l.arm.rotation.x=-swing*l.side;}
    }
  }
}
let playerGender='male';
const player=makeCharacter(playerGender);scene.add(player);player.position.set(0,0,12);
const shape=new CANNON.Sphere(.48);
const playerBody=new CANNON.Body({mass:75,shape,position:new CANNON.Vec3(0,.52,12),fixedRotation:true,linearDamping:.88,material:matPlayer});
playerBody.updateMassProperties();world.addBody(playerBody);

const remotePlayers=new Map();
function createRemote(id){
  const model=makeCharacter('female',0x9a4f3e);scene.add(model);remotePlayers.set(id,{model,target:new THREE.Vector3()});
}
let socket=null,online=false,myId=null;
function status(msg){document.querySelector('#status').textContent=msg;}
function toast(msg){document.querySelector('#toast').textContent=msg;}
function connect(url,room){
  try{
    socket=io(url,{transports:['websocket','polling'],timeout:8000});
    socket.on('connect',()=>{online=true;myId=socket.id;socket.emit('join-room',{room,position:{x:player.position.x,z:player.position.z}});status('Online · Room '+room);toast('Connected. Other players will appear in this district.');});
    socket.on('connect_error',()=>{status('Offline · Server not reachable');toast('Could not connect. Check the server URL and try again.');});
    socket.on('room-state',list=>{for(const p of list){if(p.id!==myId&&!remotePlayers.has(p.id))createRemote(p.id);}});
    socket.on('player-joined',p=>{if(p.id!==myId&&!remotePlayers.has(p.id))createRemote(p.id);});
    socket.on('player-moved',p=>{if(p.id===myId)return;if(!remotePlayers.has(p.id))createRemote(p.id);remotePlayers.get(p.id).target.set(p.x,0,p.z);});
    socket.on('player-left',id=>{const p=remotePlayers.get(id);if(p){scene.remove(p.model);remotePlayers.delete(id);}});
    socket.on('disconnect',()=>{online=false;status('Offline · Single-player');});
  }catch(e){toast('Multiplayer setup failed. Continue in single-player.');}
}
document.querySelector('#connect').onclick=()=>document.querySelector('#onlinePanel').classList.add('open');
document.querySelector('#join').onclick=()=>{
  const url=document.querySelector('#serverUrl').value.trim(),room=document.querySelector('#room').value.trim()||'city-square';
  if(!url){toast('Paste your deployed multiplayer server URL first.');return;}
  document.querySelector('#onlinePanel').classList.remove('open');connect(url,room);
};
document.querySelector('#offline').onclick=()=>document.querySelector('#onlinePanel').classList.remove('open');

let yaw=0,pitch=.22,keys={},joy={x:0,y:0},running=false,inside=null;
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.key.toLowerCase()==='e')interact();if(e.key==='Shift')running=true;});
addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false;if(e.key==='Shift')running=false;});
document.querySelector('#enter').onclick=interact;
document.querySelector('#run').onpointerdown=()=>running=true;
document.querySelector('#run').onpointerup=()=>running=false;
document.querySelector('#switch').onclick=()=>{
  playerGender=playerGender==='male'?'female':'male';
  const replacement=makeCharacter(playerGender);
  // Keep the player root and physics body stable; the loaded rig lives beneath it.
  replacement.position.set(0,0,0);
  player.clear();
  player.add(replacement);
  player.userData=replacement.userData;
  toast(`Selected ${playerGender} character.`);
};

function nearestDoor(){
  let best=null,dist=1e9;
  for(const b of buildingDefs){const d=Math.hypot(player.position.x-b.doorX,player.position.z-b.doorZ);if(d<dist){dist=d;best=b;}}
  return dist<4.8?best:null;
}
function interact(){
  if(inside){const exitX=inside.exitX,exitZ=inside.exitZ;scene.remove(inside.room);inside=null;player.position.set(exitX,0,exitZ);playerBody.position.set(exitX,.52,exitZ);toast('You left the building.');return;}
  const b=nearestDoor();
  if(!b){toast('Walk closer to a building entrance to enter.');return;}
  inside=b;
  // Simple furnished interior room, spawned inside building footprint.
  const room=new THREE.Group();scene.add(room);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(b.w-1,b.d-1),material(0x9b8065));floor.rotation.x=-Math.PI/2;floor.position.set(b.x,.08,b.z);room.add(floor);
  const sofa=boxMesh(2.8,.8,1.1,0x6d5360,b.x-2,.5,b.z-1);room.add(sofa);
  const table=boxMesh(1.4,.15,1.1,0x684a32,b.x+1,.65,b.z);room.add(table);
  const lamp=boxMesh(.18,1.7,.18,0xd9c18c,b.x+3,.85,b.z-2);room.add(lamp);
  const exitX=b.x,exitZ=b.doorZ+2.8;
  player.position.set(b.x,0,b.z);playerBody.position.set(b.x,.52,b.z);
  toast('Entered '+b.name+'. Press E to return outside.');
  inside={...b,room,exitX,exitZ};
}

const stick=document.querySelector('#stick'),knob=document.querySelector('#knob');
let stickPointer=null;
stick.addEventListener('pointerdown',e=>{stickPointer=e.pointerId;stick.setPointerCapture(e.pointerId);moveStick(e);});
stick.addEventListener('pointermove',e=>{if(e.pointerId===stickPointer)moveStick(e);});
function moveStick(e){
  const r=stick.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
  let dx=e.clientX-cx,dy=e.clientY-cy,len=Math.hypot(dx,dy),max=42;
  if(len>max){dx=dx/len*max;dy=dy/len*max;}
  knob.style.transform=`translate(${dx}px,${dy}px)`;joy.x=dx/max;joy.y=dy/max;
}
function releaseStick(){stickPointer=null;joy={x:0,y:0};knob.style.transform='translate(0,0)';}
stick.addEventListener('pointerup',releaseStick);stick.addEventListener('pointercancel',releaseStick);

let lookPointer=null,lastLookX=0,lastLookY=0;
renderer.domElement.addEventListener('pointerdown',e=>{if(e.clientX<innerWidth*.42)return;lookPointer=e.pointerId;lastLookX=e.clientX;lastLookY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);});
renderer.domElement.addEventListener('pointermove',e=>{if(e.pointerId!==lookPointer)return;yaw-=(e.clientX-lastLookX)*.004;pitch=THREE.MathUtils.clamp(pitch+(e.clientY-lastLookY)*.002,-.12,.7);lastLookX=e.clientX;lastLookY=e.clientY;});
renderer.domElement.addEventListener('pointerup',()=>lookPointer=null);
renderer.domElement.addEventListener('pointercancel',()=>lookPointer=null);

status('Loading optimized male/female rigged character assets…');
getCharacterAsset('male').then(g=>{if(g)status('Single-player · Male AAA-style rig loaded');else status('Character asset missing · add the GLB files in public/models');});
getCharacterAsset('female').then(g=>{if(!g)console.warn('Female GLB missing from public/models');});
let lastSend=0,clock=new THREE.Clock();
function animate(){
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.04);
  const fwd=new THREE.Vector3(Math.sin(yaw),0,Math.cos(yaw));
  const right=new THREE.Vector3(fwd.z,0,-fwd.x);
  const input=new THREE.Vector3();
  if(keys.w||keys.arrowup)input.add(fwd);
  if(keys.s||keys.arrowdown)input.sub(fwd);
  if(keys.d||keys.arrowright)input.add(right);
  if(keys.a||keys.arrowleft)input.sub(right);
  input.addScaledVector(fwd,-joy.y);input.addScaledVector(right,joy.x);
  if(input.lengthSq()>0){
    input.normalize();
    const speed=running||keys.shift?8.5:4.6;
    playerBody.velocity.x=input.x*speed;playerBody.velocity.z=input.z*speed;
    player.rotation.y=Math.atan2(input.x,input.z);
    setCharacterMotion(player, running||keys.shift?'run':'walk');
  }else{playerBody.velocity.x*=.75;playerBody.velocity.z*=.75;setCharacterMotion(player,'idle');}
  world.step(1/60,dt,3);
  for(const model of activeMixers){if(model.userData.mixer)model.userData.mixer.update(dt);}
  player.position.set(playerBody.position.x,Math.max(0,playerBody.position.y-.52),playerBody.position.z);
  player.position.y=0;
  const target=player.position.clone().add(new THREE.Vector3(0,1.55,0));
  const offset=new THREE.Vector3(Math.sin(yaw)*7,3.2+pitch*5,Math.cos(yaw)*7);
  camera.position.lerp(target.clone().add(offset),.12);camera.lookAt(target);
  for(const p of remotePlayers.values()){p.model.position.lerp(p.target,.18);if(p.model.userData.mixer)p.model.userData.mixer.update(dt);}
  if(online&&socket?.connected&&performance.now()-lastSend>80){socket.emit('move',{x:player.position.x,z:player.position.z,rotation:player.rotation.y});lastSend=performance.now();}
  renderer.render(scene,camera);
}
animate();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
