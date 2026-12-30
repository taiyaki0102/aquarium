// 海の時刻を変える時計
import { controls } from './controls.js';
import { daytime } from './daytime.js';

// 開くボタン（太陽の位置が分かる小さな時計）
const button = document.createElement('button');
button.type = 'button';
button.setAttribute('aria-label', '海の時刻を変える');
button.setAttribute('aria-expanded', 'false');
button.setAttribute('aria-controls', 'dial');
button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">
  <circle cx="12" cy="12" r="8"/><circle class="sun" cx="12" cy="4" r="2.2" fill="currentColor"/>
</svg>`;
const smallSun = button.querySelector('.sun');

const dial = document.createElement('div');
dial.id = 'dial';
dial.innerHTML = `
  <div id="ring" role="slider" tabindex="0" aria-label="海の時刻" aria-valuemin="0" aria-valuemax="1439"></div>
  <div id="knob"></div>
  <div id="face"><output></output><button type="button"></button></div>`;
const ring = dial.querySelector('#ring');
const time = dial.querySelector('output');
const flow = dial.querySelector('#face button');
time.setAttribute('aria-live', 'off'); // 時刻が進むたびに読み上げない
controls.append(dial, button);

function open(yes) {
  dial.classList.toggle('open', yes);
  button.setAttribute('aria-expanded', String(yes));
}
button.addEventListener('click', () => open(!dial.classList.contains('open')));
addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || !dial.classList.contains('open')) return;
  open(false);
  button.focus();
});
addEventListener('pointerdown', (event) => {
  if (!controls.contains(event.target)) open(false); // 海を触ったら閉じる
});

// 時間を止める・進める
function showFlow() {
  flow.textContent = daytime.flowing ? '時間を止める' : '時間を進める';
}
flow.addEventListener('click', () => {
  daytime.flowing = !daytime.flowing;
  showFlow();
});
showFlow();

// 輪をつまんで回す
let dragging = false;
function turn(event) {
  const box = ring.getBoundingClientRect();
  const x = event.clientX - (box.left + box.width / 2);
  const y = event.clientY - (box.top + box.height / 2);
  const angle = Math.atan2(x, -y); // 真上が0、右回りに増える
  daytime.hour = (12 + (angle / (Math.PI * 2)) * 24 + 24) % 24;
}
ring.addEventListener('pointerdown', (event) => {
  dragging = true;
  daytime.held = true; // つまんでいる間は、時間を進めない
  ring.setPointerCapture(event.pointerId);
  turn(event);
});
ring.addEventListener('pointermove', (event) => { if (dragging) turn(event); });
function release() {
  dragging = false;
  daytime.held = false;
}
ring.addEventListener('lostpointercapture', release);

// キーボード：矢印で10分、PageUp / PageDownで1時間
const steps = { ArrowRight: 1 / 6, ArrowUp: 1 / 6, ArrowLeft: -1 / 6, ArrowDown: -1 / 6, PageUp: 1, PageDown: -1 };
ring.addEventListener('keydown', (event) => {
  if (!(event.key in steps)) return;
  event.preventDefault();
  daytime.hour = (daytime.hour + steps[event.key] + 24) % 24;
});

let shown = -1; // 表示中の時刻（分）
export function updateDial() {
  const minutes = Math.floor(daytime.hour * 60);
  if (minutes === shown) return; // 変わった時だけ書き直す
  shown = minutes;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const angle = ((minutes / 60 - 12) / 24) * 360;
  dial.style.setProperty('--turn', `${angle}deg`);
  dial.classList.toggle('night', h >= 19 || h < 5);
  smallSun.setAttribute('transform', `rotate(${angle} 12 12)`);
  time.textContent = `${h}:${String(m).padStart(2, '0')}`;
  ring.setAttribute('aria-valuenow', minutes);
  ring.setAttribute('aria-valuetext', `${h}時${m}分`);
}
