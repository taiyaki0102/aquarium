// マウスや指の位置
import * as THREE from 'three';
import { camera } from './stage.js';

const target = new THREE.Vector2(); // 本当の位置（-1〜1）
const lookTarget = new THREE.Vector2(); // 視点を向けたい方
let still = 99; // 動かなくなってからの秒数

export const pointer = {
  screen: new THREE.Vector2(), // なめらかに追いかける位置（-1〜1）
  look: new THREE.Vector2(), // 視点を動かすための、もっとゆっくりした位置
  power: 0, // 魚への影響（0：なし 〜 1：強い）
};

function move(event) {
  if (event.target instanceof Element && event.target.closest('#controls')) {
    leave(); // 時計や音のボタンを触っている間は、魚を驚かせない
    return;
  }
  target.set((event.clientX / innerWidth) * 2 - 1, 1 - (event.clientY / innerHeight) * 2);
  lookTarget.copy(target);
  if (pointer.power < 0.05) pointer.screen.copy(target); // 触り始めは、その場所から
  still = 0;
}
function leave() {
  still = 99;
  lookTarget.set(0, 0); // 視点は、ゆっくり正面に戻す
}
addEventListener('pointermove', move);
addEventListener('pointerdown', move);
addEventListener('pointerup', (event) => { if (event.pointerType !== 'mouse') leave(); });
addEventListener('pointercancel', leave);
document.documentElement.addEventListener('pointerleave', leave);

export function updatePointer(dt) {
  still += dt;
  // じっとしていると、魚は慣れて戻ってくる
  const wanted = still < 1.5 ? 1 : 0;
  pointer.power += (wanted - pointer.power) * (1 - Math.exp(-dt * (wanted ? 6 : 0.9)));
  pointer.screen.lerp(target, 1 - Math.exp(-dt * 7));
  pointer.look.lerp(lookTarget, 1 - Math.exp(-dt * 0.9));
}

// 奥行きzの場所で、指している所の位置を返す
export function pointAt(z, out) {
  const y = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * (camera.position.z - z);
  return out.set(
    camera.position.x + pointer.screen.x * y * camera.aspect,
    camera.position.y + pointer.screen.y * y,
    z
  );
}
