// 水中のちり
import * as THREE from 'three';
import { clock, random } from './shared.js';
import { scene } from './stage.js';

// 水中のちり
const dotCanvas = document.createElement('canvas');
dotCanvas.width = 32;
dotCanvas.height = 32;
const dotCtx = dotCanvas.getContext('2d');
const dot = dotCtx.createRadialGradient(16, 16, 0, 16, 16, 16);
dot.addColorStop(0, 'rgba(255, 255, 255, 1)');
dot.addColorStop(1, 'rgba(255, 255, 255, 0)');
dotCtx.fillStyle = dot;
dotCtx.fillRect(0, 0, 32, 32);

const dustPoints = [];
for (let i = 0; i < 1500; i++) {
  dustPoints.push(new THREE.Vector3(random(-3, 3), random(-1.8, 1.8), random(-3, 1.4)));
}
const dust = new THREE.Points(
  new THREE.BufferGeometry().setFromPoints(dustPoints),
  new THREE.PointsMaterial({
    map: new THREE.CanvasTexture(dotCanvas),
    color: 0xd8f8ff,
    size: 0.02,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
  })
);
scene.add(dust);

export function updateDust() {
  // 水の流れで、全体がゆっくり揺れる
  dust.position.x = Math.sin(clock.value * 0.1) * 0.3;
  dust.position.y = Math.sin(clock.value * 0.13) * 0.15;
  dust.rotation.z = Math.sin(clock.value * 0.07) * 0.05;
}
