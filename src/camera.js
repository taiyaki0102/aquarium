// 小さく漂う、ゆっくりしたカメラ
import { clock, random } from './shared.js';
import { pointer } from './pointer.js';
import { camera } from './stage.js';

const FISH_FAR = 5.85; // カメラの後退も含めた、奥の魚までの距離
const VIEW_HALF_WIDTH = 4.36; // 群れの端からカメラの横移動分を引く
const drift = { x: 0, y: 0, roll: 0 };
const from = { x: 0, y: 0, roll: 0 };
const to = { x: 0, y: 0, roll: 0 };
let mode = 'wait';
let timer = random(2, 5);
let progress = 0;
let duration = 0;
let previousAspect = 0;

function startMove() {
  from.x = drift.x;
  from.y = drift.y;
  from.roll = drift.roll;
  to.x = random(-0.17, 0.17);
  to.y = random(-0.09, 0.09);
  to.roll = random(-0.004, 0.004);
  duration = random(8, 16);
  progress = 0;
  mode = 'move';
}

export function updateCamera(dt) {
  // 魚の端が画面に入らないよう、横長の画面では画角を狭める
  if (camera.aspect !== previousAspect) {
    const wantedFov = 2 * Math.atan(VIEW_HALF_WIDTH / (FISH_FAR * camera.aspect)) * 180 / Math.PI;
    // 45度より広げない（広げると、水面や砂の端が見えてしまう）
    camera.fov = Math.min(45, wantedFov);
    camera.updateProjectionMatrix();
    previousAspect = camera.aspect;
  }

  let left = dt;
  while (left > 0) {
    const step = Math.min(left, timer);
    timer -= step;
    left -= step;

    if (mode === 'move') {
      progress = Math.min(progress + step / duration, 1);
      const eased = progress * progress * (3 - 2 * progress); // なめらかに加速して減速
      drift.x = from.x + (to.x - from.x) * eased;
      drift.y = from.y + (to.y - from.y) * eased;
      drift.roll = from.roll + (to.roll - from.roll) * eased;
    }

    if (timer <= 0) {
      if (mode === 'wait') {
        startMove();
        timer = duration;
      } else {
        mode = 'wait';
        timer = random(2, 5);
      }
    }
  }

  const t = clock.value;
  // 位相の違う小さなゆれを重ね、待機中も水中らしい動きを続ける
  const breathe = Math.sin(t * 0.43 + 0.7) * 0.025 + Math.sin(t * 0.19) * 0.012;
  const sway = Math.sin(t * 0.31 + 1.8) * 0.035 + Math.sin(t * 0.13) * 0.018;
  const depth = Math.sin(t * 0.17 + 0.4) * 0.15;
  // 指している方を、少しだけのぞき込む
  const { look } = pointer;
  camera.position.set(drift.x + sway + look.x * 0.12, drift.y + breathe + look.y * 0.06, 1.9 + depth);
  camera.rotation.set(
    Math.sin(t * 0.27 + 0.3) * 0.006 + look.y * 0.006,
    Math.sin(t * 0.21 + 2.1) * 0.008 - look.x * 0.01,
    drift.roll + Math.sin(t * 0.34 + 0.9) * 0.005,
  );
}
