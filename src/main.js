// 全体をまとめて、毎フレーム動かす
import { clock } from './shared.js';
import { camera, renderer } from './stage.js';
import './seabed.js';
import './coral.js';
import './surface.js';
import { manta } from './manta.js';
import { updateCrowd } from './sardines.js';
import { updateRays } from './rays.js';
import { updateDust } from './dust.js';
import { composer } from './finish.js';

document.getElementById('message').remove(); // 準備ができたので案内を消す

let last = performance.now();
renderer.setAnimationLoop((now) => {
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  clock.value += dt;

  manta.update(dt); // イワシより先に動かす（よける計算で位置を使う）
  updateCrowd(dt);
  updateRays();
  updateDust();

  // 水中で撮っているように、カメラをゆっくり揺らす
  camera.position.x = Math.sin(clock.value * 0.17) * 0.08;
  camera.position.y = Math.sin(clock.value * 0.23) * 0.05;
  camera.rotation.z = Math.sin(clock.value * 0.13) * 0.008;
  composer.render();
});
