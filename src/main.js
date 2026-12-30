// 全体をまとめて、毎フレーム動かす
import { clock } from './shared.js';
import { renderer } from './stage.js';
import { updateCamera } from './camera.js';
import { updatePointer } from './pointer.js';
import { updateDaytime } from './daytime.js';
import './seabed.js';
import './coral.js';
import './surface.js';
import { manta } from './manta.js';
import { updateCrowd } from './sardines.js';
import { updateRays } from './rays.js';
import { updateDust } from './dust.js';
import { updatePlankton } from './plankton.js';
import './credits.js';
import './hint.js';
import { watchSpeed } from './quality.js';
import { updateDial } from './dial.js';
import { updateSound } from './sound.js';
import { composer } from './finish.js';

document.getElementById('message').remove(); // 準備ができたので案内を消す

let last = performance.now();
renderer.setAnimationLoop((now) => {
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  clock.value += dt;

  updateDaytime(dt);
  updatePointer(dt);
  manta.update(dt); // イワシより先に動かす（よける計算で位置を使う）
  updateCamera(dt); // イワシより先に動かす（画面に映る魚を選ぶのに使う）
  updateCrowd(dt);
  updateRays();
  updateDust();
  updatePlankton();
  updateDial();
  updateSound();

  composer.render();
  watchSpeed(dt);
});
