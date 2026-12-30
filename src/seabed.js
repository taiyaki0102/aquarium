// 海底：岩と砂
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { caustics } from './caustics.js';
import { asset, random } from './shared.js';
import { camera, scene } from './stage.js';

// 岩
const rockGltf = await new GLTFLoader().loadAsync(asset('rock/rock_face_01_1k.gltf'));
rockGltf.scene.children[0].material.onBeforeCompile = (shader) => {
  caustics(shader);
  // 岩の上の面に、藻や石灰藻（ピンク色の藻）をまだらに付ける
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    `float top = smoothstep(-0.1, 0.7, inverseTransformDirection(normal, viewMatrix).y);
    vec3 q = seaPos * 7.0;
    float patchA = sin(q.x + sin(q.y * 1.7 + q.z)) + sin(q.z * 1.3 + sin(q.x * 2.1)) + sin(q.y * 2.3 + q.x) * 0.6;
    vec3 r = seaPos * 19.0;
    float patchB = sin(r.x + sin(r.z * 1.6)) * sin(r.y + sin(r.x * 1.3)) * 0.8;
    vec3 algae = mix(vec3(0.8, 0.95, 0.65), vec3(1.35, 0.85, 0.95), smoothstep(-0.6, 0.9, sin(q.x * 0.5) + sin(q.z * 0.6 + q.y)));
    outgoingLight *= mix(vec3(1.0), algae, smoothstep(0.1, 1.3, patchA + patchB) * (0.35 + top * 0.65));
    #include <opaque_fragment>`
  );
};

const ground = []; // 生き物を付けられる場所（岩と砂）

// 横, 高さ, 奥行き, 大きさ, 向き, 後ろへの倒し方
function addRock(x, y, z, size, turn, tilt) {
  const rock = rockGltf.scene.clone(); // コピーを作る
  rock.position.set(x, y, z);
  rock.scale.setScalar(size);
  rock.rotation.set(-tilt, turn, 0, 'YXZ'); // 向きを決めてから、後ろへ倒す
  rock.updateMatrixWorld(true);
  scene.add(rock);
  ground.push(rock);
}

// 左の岩山
addRock(-2.5, -1.7, -1.6, 0.62, 0.7, 0.15);
addRock(-1.4, -1.55, -1.2, 0.3, 0.9, 0.5);
addRock(-0.6, -1.5, -0.9, 0.17, -0.6, 0.4);
// 右の岩
addRock(2.7, -1.7, -1.8, 0.45, -0.7, 0.2);
addRock(1.6, -1.5, -1.1, 0.18, 0.5, 0.4);
// 奥の岩
addRock(0.4, -1.8, -4.6, 0.42, 0.3, 0.2);

// 砂の絵を描く
const sandCanvas = document.createElement('canvas');
sandCanvas.width = 512;
sandCanvas.height = 512;
const sandCtx = sandCanvas.getContext('2d');
sandCtx.fillStyle = '#9fb0ac';
sandCtx.fillRect(0, 0, 512, 512);
for (let i = 0; i < 40000; i++) {
  sandCtx.fillStyle = Math.random() < 0.5 ? 'rgba(60, 50, 40, 0.18)' : 'rgba(255, 250, 235, 0.18)';
  sandCtx.fillRect(random(0, 512), random(0, 512), random(1, 3), random(1, 3));
}
const sandTexture = new THREE.CanvasTexture(sandCanvas);
sandTexture.colorSpace = THREE.SRGBColorSpace;
sandTexture.wrapS = THREE.RepeatWrapping; // 横にくり返す
sandTexture.wrapT = THREE.RepeatWrapping; // 縦にくり返す
sandTexture.repeat.set(10, 8);
sandTexture.anisotropy = 8; // 斜めから見てもぼやけにくくする

// 海底の形を作る
const sandGeometry = new THREE.PlaneGeometry(16, 12, 240, 180);
sandGeometry.rotateX(-Math.PI / 2); // 寝かせる
const sandPoints = sandGeometry.attributes.position;
for (let i = 0; i < sandPoints.count; i++) {
  const x = sandPoints.getX(i);
  const z = sandPoints.getZ(i);
  const hill = Math.sin(x * 0.9 + z * 0.5) * 0.12 + Math.sin(x * 0.4 - z * 1.1) * 0.1;
  const ripple = Math.sin(z * 14 + Math.sin(x * 1.7) * 1.5 + x * 2) * 0.012;
  sandPoints.setY(i, hill + ripple);
}
sandGeometry.computeVertexNormals(); // 面の向きを計算し直す

const sandMaterial = new THREE.MeshStandardMaterial({ map: sandTexture, roughness: 1 });
sandMaterial.onBeforeCompile = caustics; // 岩と同じ光の模様
const sand = new THREE.Mesh(sandGeometry, sandMaterial);
sand.position.set(0, -1.35, -4);
sand.updateMatrixWorld(true);
scene.add(sand);
ground.push(sand);

// 生き物が集まる所。カメラから見た画面の範囲：左, 右, 下, 上（-1〜1）
const nests = [
  [-1.0, -0.55, -0.7, 0.0], [-1.0, -0.55, -0.7, 0.0], // 左の岩山（多めにする）
  [-0.8, -0.45, -0.95, -0.5], [-0.75, -0.45, -0.8, -0.35],
  [-0.26, -0.02, -0.97, -0.84], // 手前の小岩
  [0.38, 0.65, -0.97, -0.75], // 右手前の岩
  [0.7, 1.0, -0.8, -0.28], [0.7, 1.0, -0.8, -0.28], // 右の岩
  [-0.16, 0.18, -0.45, -0.22], // 奥の岩
];
// 画面の形が変わっても同じ配置になるよう、決まった形のカメラで探す
const finder = new THREE.PerspectiveCamera(45, 1.75, 0.01, 50);
finder.position.copy(camera.position);
finder.updateMatrixWorld(true);
const ray = new THREE.Raycaster();
const spot = new THREE.Vector2();

// 岩や砂の見えている表面から、生き物を付ける場所を1つ選ぶ
export function findGround() {
  for (;;) {
    const [left, right, bottom, top] = nests[Math.floor(random(0, nests.length))];
    ray.setFromCamera(spot.set(random(left, right), random(bottom, top)), finder);
    const hit = ray.intersectObjects(ground, true)[0];
    if (!hit || hit.object === sand) continue; // 砂の上には付けない
    const normal = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
    if (normal.y > 0.05) return { point: hit.point, normal }; // 下向きの面には付けない
  }
}
