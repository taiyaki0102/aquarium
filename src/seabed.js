// 海底：岩と砂
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { caustics } from './caustics.js';
import { random } from './shared.js';
import { scene } from './stage.js';

// 岩
const rockGltf = await new GLTFLoader().loadAsync('/rock/rock_face_01_1k.gltf');
rockGltf.scene.children[0].material.onBeforeCompile = caustics;

// 横, 高さ, 奥行き, 大きさ, 向き, 後ろへの倒し方
function addRock(x, y, z, size, turn, tilt) {
  const rock = rockGltf.scene.clone(); // コピーを作る
  rock.position.set(x, y, z);
  rock.scale.setScalar(size);
  rock.rotation.set(-tilt, turn, 0, 'YXZ'); // 向きを決めてから、後ろへ倒す
  scene.add(rock);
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
scene.add(sand);
