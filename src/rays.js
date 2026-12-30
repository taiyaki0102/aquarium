// 水面から差す光の筋
import * as THREE from 'three';
import { clock, random } from './shared.js';
import { scene } from './stage.js';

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

export function updateRays() {
  for (const ray of rays) {
    ray.mesh.rotation.z = ray.angle + Math.sin(clock.value * 0.2 + ray.phase) * 0.05;
    ray.mesh.material.opacity = 0.1 + Math.sin(clock.value * 0.6 + ray.phase) * 0.06;
  }
}
