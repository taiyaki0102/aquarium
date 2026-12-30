import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { loadFish, createFish } from './fish-kit.js';

// 1. 舞台：物を置く空間
const scene = new THREE.Scene();
const canvas = document.createElement('canvas');
canvas.width = 512;
canvas.height = 512;
const ctx = canvas.getContext('2d');

const gradient = ctx.createRadialGradient(330, 60, 0, 330, 60, 560);
gradient.addColorStop(0, '#d8fff8'); // 光の中心
gradient.addColorStop(0.35, '#5fdcf5');
gradient.addColorStop(0.7, '#1690e8');
gradient.addColorStop(1, '#0a3fa8');// 深い海
ctx.fillStyle = gradient;
ctx.fillRect(0, 0, 512, 512);

const seaTexture = new THREE.CanvasTexture(canvas);
seaTexture.colorSpace = THREE.SRGBColorSpace;
scene.background = seaTexture;
scene.fog = new THREE.Fog(0x1c78d0, 1, 9);

// 2. カメラ：どこから見るか
const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.01, 50);
camera.position.z = 2;

// 3. レンダラー：絵を描く係
const renderer = new THREE.WebGLRenderer({ antialias: true});
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
document.body.style.margin = '0';
document.body.appendChild(renderer.domElement);

// 光：これがないと魚が真っ黒になる
scene.add(new THREE.HemisphereLight(0xbfe3ff, 0x10202c, 1.5));
const light = new THREE.DirectionalLight(0xffffff, 3);
light.position.set(0.5, 2, 1);
scene.add(light);

// イワシ
await loadFish('/fish/', ['maiwashi']);
const random = (min, max) => min + Math.random() * (max - min);
const EDGE = 4; // ここより外は見えない
const randomCenter = (size) => (random(-1, 1) + random(-1, 1) + random(-1, 1)) /3 * size;

let time = 0;
// xの場所での、波の高さを返す
const wave = (x) =>  
  0.3 + // 全体を上げて、岩を避ける
  Math.sin(x * 1.5 + time * 0.3) * 0.35 + // 大きな波
  Math.sin(x * 2.3 - time * 0.2) * 0.12; // 小さな波

// 奥行きのうねり
const depth = (x) => Math.sin(x * 0.9 + time * 0.2) * 0.8;
// 帯の太さ (0.2~1.2倍)
const thickness = (x) => 0.7 + Math.sin(x * 1.1 - time * 0.25) * 0.5;

class Sardine {
  // 生まれた時に1回だけ動く
  constructor() {
    this.fish = createFish('maiwashi');
    this.fish.object.rotation.y = -Math.PI / 2;
    this.fish.setMotion('swim');
    scene.add(this.fish.object);
    this.reset();
    this.fish.object.position.x = random(-EDGE, EDGE); // 最初から散らばらせる
  }

  // 右の外に戻し、高さ・奥行き・待ち時間を決め直す
  reset() {
    this.offsetY = random(-0.25, 0.25); // 波の道からのずれ
    this.fish.object.position.set(EDGE, 0, random(-1.5, 0));
  }

  // 毎フレームの処理
  update(dt) {
    this.fish.update(dt);
    const p = this.fish.object.position;
    p.x -= this.fish.currentSpeed * dt;
    p.y = wave(p.x) + this.offsetY;

    // 少し先を向かせる
    this.fish.object.lookAt(p.x - 0.1, wave(p.x - 0.1) + this.offsetY, p.z);

    if (p.x <= -EDGE) {
      this.reset();
    }
  }
}

// 30匹作って、配列に入れる
const sardines = [];
for (let i = 0; i < 30; i++) {
  sardines.push(new Sardine());
}

// 軽いイワシの形を読み込む
const COUNT = 3000;
const gltf = await new GLTFLoader().loadAsync('/fish/maiwashi_lo.glb');
let model;
gltf.scene.traverse((o) => { if (o.isMesh) model = o;});
model.geometry.rotateY(-Math.PI / 2); //頭の向きを揃える
model.material.transparent = false;
model.material.alphaTest = 0.5; // ひれの透明な部分を描かない

// 尾を振らせる
const swimTime = { value: 0 };
model.material.onBeforeCompile = (shader) => {
  shader.uniforms.swimTime = swimTime;
  shader.vertexShader = 'uniform float swimTime;\n' + shader.vertexShader.replace(
    '#include <begin_vertex>',
    `#include <begin_vertex>
    float tail = 1.0 - smoothstep(-0.1, 0.05, position.z);
    float phase = float(gl_InstanceID) * 1.7;
    transformed.x += sin(position.z * 30.0 + swimTime * 15.0 + phase) * 0.02 * tail;`
  );
};

// 同じ形をまとめて描く
const crowd = new THREE.InstancedMesh(model.geometry, model.material, COUNT);
crowd.frustumCulled = false;
scene.add(crowd);

// 1匹ずつのデータ
const crowdData = [];
for (let i = 0; i < COUNT; i++) {
  crowdData.push({
    x: random(-EDGE, EDGE),
    y: randomCenter(1.0), // 波の道からのずれ
    z: -1.7 + randomCenter(1.3), // -1.7を中心に散らばる
    speed: random(0.3, 0.4),
  });
}

const dummy = new THREE.Object3D(); // 位置と向きの計算用
dummy.scale.setScalar(0.7);
function updateCrowd(dt) {
  for (let i = 0; i < COUNT; i++) {
    const f = crowdData[i];
    f.x -= f.speed * dt;
    if (f.x <= -EDGE) f.x = EDGE;

    const nx = f.x - 0.1; // 少し先のx
    dummy.position.set(
      f.x,
      wave(f.x) + f.y * thickness(f.x),
      depth(f.x) + f.z
    );
    dummy.lookAt(nx, wave(nx) + f.y * thickness(nx), depth(nx) + f.z);
    dummy.updateMatrix();
    crowd.setMatrixAt(i, dummy.matrix); // i番目の場所を登録
  }
  crowd.instanceMatrix.needsUpdate = true; // 変更をGPUに伝える
}

// 岩
const rockGltf = await new GLTFLoader().loadAsync('/rock/rock_face_01_1k.gltf');

// 岩にゆらめく光の模様をつける
const rockMaterial = rockGltf.scene.children[0].material;
rockMaterial.onBeforeCompile = (shader) => {
  shader.uniforms.swimTime = swimTime;

  // 頂点シェーダー：海の中での位置を、次に渡す
  shader.vertexShader = 'varying vec3 seaPos;\n' + shader.vertexShader.replace(
    '#include <begin_vertex>',
    `#include <begin_vertex>
    seaPos = (modelMatrix * vec4(position, 1.0)).xyz;`
  );

  // フラグメントシェーダー：色に光の模様を足す
  shader.fragmentShader = `
    varying vec3 seaPos;
    uniform float swimTime;
    float ripple(vec2 p, float t) {
      p += sin(p.yx * 1.7 + t) * 0.6;
      p += sin(p.yx * 2.3 - t * 1.3) * 0.35;
      float line = abs(sin(p.x * 2.0) + sin(p.y * 2.0)) * 0.5;
      return pow(1.0 - line, 5.0);
    }
  ` + shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    `float up = inverseTransformDirection(normal, viewMatrix).y;
    vec2 p = vec2(seaPos.x + seaPos.y * 0.3, seaPos.z - seaPos.y) * 5.0;
    float lightAmount = ripple(p, swimTime) + ripple(p.yx * 1.4 + 3.0, swimTime * 0.8);
    outgoingLight += vec3(0.5, 0.9, 1.0) * lightAmount * smoothstep(-0.3, 0.8, up) * 0.45;
    #include <opaque_fragment>`
  );
};

// 横, 高さ, 奥行き, 大きさ, 向き
function addRock(x, y, z, size, turn) {
  const rock = rockGltf.scene.clone(); //コピーを作る
  rock.position.set(x, y, z);
  rock.scale.setScalar(size);
  rock.rotation.y = turn;
  scene.add(rock);
}

addRock(-2.4, -2.0, -1.2, 0.7, 0.6); // 左の高い岩
addRock(-0.6, -2.7, -1.0, 0.6, -0.3); // 中央の低い岩
addRock(3.0, -2.8, -1.4, 0.6, -0.6);  // 右の岩

// 光の筋の絵を描く
const rayCanvas = document.createElement('canvas');
rayCanvas.width = 128;
rayCanvas.height = 256;
const rayCtx = rayCanvas.getContext('2d');

// 横：中央が白く、両端が黒い
const across = rayCtx.createLinearGradient(0, 0, 128, 0);
across.addColorStop(0, 'black');
across.addColorStop(0.5, 'white');
across.addColorStop(1, 'black');
rayCtx.fillStyle = across;
rayCtx.fillRect(0, 0, 128, 256);

// 縦：下へ行くほど黒くする
const down = rayCtx.createLinearGradient(0, 0, 0, 256);
down.addColorStop(0, 'rgba(0, 0, 0, 0)');
down.addColorStop(1, 'rgba(0, 0, 0, 1)');
rayCtx.fillStyle = down;
rayCtx.fillRect(0, 0, 128, 256);
const rayTexture = new THREE.CanvasTexture(rayCanvas);

// 光の筋を並べる
const rayGeometry = new THREE.PlaneGeometry(1, 6);
rayGeometry.translate(0, -3, 0); // 上の端を回転の中心にする
const rays = [];
for (let i = 0; i < 9; i++) {
  const mesh = new THREE.Mesh(rayGeometry, new THREE.MeshBasicMaterial({
    map: rayTexture,
    color: 0xbff4ff,
    transparent: true,
    blending: THREE.AdditiveBlending, // 後ろの色に光を足す
    depthWrite: false,
    fog: false,
  }));
  mesh.position.set(1 + random(-0.4, 0.4), 2.6, random(-2.5, 0));
  mesh.scale.x = random(0.3, 1);
  scene.add(mesh);
  rays.push({ mesh, angle: -0.9 + i * 0.2, phase: random(0, 6) });
}

function updateRays() {
  for (const ray of rays) {
    ray.mesh.rotation.z = ray.angle + Math.sin(time * 0.2 + ray.phase) * 0.05;
    ray.mesh.material.opacity = 0.2 + Math.sin(time * 0.6 + ray.phase) * 0.12;
  }
}

// 4. 毎フレーム描く
let last = performance.now();
renderer.setAnimationLoop((now) => {
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  time += dt;

  for (const sardine of sardines) {
    sardine.update(dt);
  }

  swimTime.value = time;
  updateCrowd(dt);
  updateRays();
  renderer.render(scene, camera);
})