// 朝、昼、夕方、夜と、海の色をゆっくり変える
import * as THREE from 'three';

const DAY = 480; // 1日の長さ（秒）

// hour：時刻、deep：深い所の色、sun：太陽の近くの色、shaft：差し込む光の強さ、warm：夕焼けの赤さ、night：夜らしさ
const scenes = [
  { hour: 0, deep: [0.07, 0.11, 0.22], sun: [0.05, 0.1, 0.17], shaft: 0.25, warm: 0, night: 1 },
  { hour: 4, deep: [0.07, 0.11, 0.22], sun: [0.05, 0.1, 0.17], shaft: 0.25, warm: 0, night: 1 },
  { hour: 6.5, deep: [1.5, 0.62, 0.72], sun: [1.15, 0.72, 0.56], shaft: 0.8, warm: 0.22, night: 0 },
  { hour: 9, deep: [1, 1, 1], sun: [1, 1, 1], shaft: 1, warm: 0, night: 0 },
  { hour: 15, deep: [1, 1, 1], sun: [1, 1, 1], shaft: 1, warm: 0, night: 0 },
  { hour: 17.8, deep: [2.4, 0.4, 0.6], sun: [0.9, 0.36, 0.26], shaft: 0.8, warm: 0.75, night: 0 },
  { hour: 19.2, deep: [0.8, 0.22, 0.38], sun: [0.4, 0.17, 0.2], shaft: 0.4, warm: 0.22, night: 0.35 },
  { hour: 21, deep: [0.07, 0.11, 0.22], sun: [0.05, 0.1, 0.17], shaft: 0.25, warm: 0, night: 1 },
  { hour: 24, deep: [0.07, 0.11, 0.22], sun: [0.05, 0.1, 0.17], shaft: 0.25, warm: 0, night: 1 },
];

export const daytime = {
  hour: 10, // 明るい午前から始める
  flowing: true, // 時間を進めるか
  held: false, // 時計をつまんでいる間はtrue
  deep: { value: new THREE.Vector3(1, 1, 1) },
  sun: { value: new THREE.Vector3(1, 1, 1) },
  shaft: { value: 1 },
  warm: { value: 0 },
  night: { value: 0 },
};

const from = new THREE.Vector3();
const to = new THREE.Vector3();
const { lerp } = THREE.MathUtils;

export function updateDaytime(dt) {
  if (daytime.flowing && !daytime.held) daytime.hour = (daytime.hour + (dt / DAY) * 24) % 24;
  const next = scenes.findIndex((s) => s.hour > daytime.hour);
  const a = scenes[next - 1];
  const b = scenes[next];
  const t = THREE.MathUtils.smoothstep(daytime.hour, a.hour, b.hour);
  // 時計で時刻を変えても、色はなめらかに追いかける
  const soft = 1 - Math.exp(-dt * 4);
  daytime.deep.value.lerp(from.fromArray(a.deep).lerp(to.fromArray(b.deep), t), soft);
  daytime.sun.value.lerp(from.fromArray(a.sun).lerp(to.fromArray(b.sun), t), soft);
  for (const key of ['shaft', 'warm', 'night']) {
    daytime[key].value = lerp(daytime[key].value, lerp(a[key], b[key], t), soft);
  }
}
