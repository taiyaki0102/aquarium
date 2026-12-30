// 画質：海を描く細かさ。右下のボタンで選べる
import { addPanel } from './controls.js';
import { setDetail } from './finish.js';

// 何も選ばない時の細かさ。スマホは画面が小さく目に近いので、細かく描く
const phone = Math.min(screen.width, screen.height) < 600;
const usual = Math.min(devicePixelRatio, phone ? 2.5 : 1.5);

const levels = {
  light: { name: '軽い', note: '動きがなめらか', detail: usual * 0.66 },
  usual: { name: '標準', note: '端末に合わせる', detail: usual },
  fine: { name: 'きれい', note: 'くっきり、電池を多く使う', detail: Math.min(Math.max(devicePixelRatio, 1.5), 3) },
};

let level = 'usual';
try {
  const saved = localStorage.getItem('quality'); // 前に選んだ画質
  if (Object.hasOwn(levels, saved)) level = saved;
} catch { /* 保存できないブラウザでは、毎回「標準」から始める */ }

let detail; // 今の細かさ
let time; // 速さを測っている秒数
let frames;
function apply(value) {
  detail = value;
  time = -3; // 変えてすぐは重いので、3秒待ってから測る
  frames = 0;
  setDetail(value);
}
apply(levels[level].detail);

// 「標準」の時だけ、とても遅いスマホでは細かさを少しずつ下げる
export function watchSpeed(dt) {
  if (level !== 'usual' || detail <= 1.5) return;
  time += dt;
  if (time > 0) frames++;
  if (time < 3) return;
  if (frames / time < 26) apply(Math.max(detail - 0.5, 1.5)); // 省電力モードの30fpsでは下げない
  else time = frames = 0;
}

// ボタンと、開く板
const button = document.createElement('button');
button.type = 'button';
button.setAttribute('aria-label', '画質を選ぶ');
button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">
  <path d="M4 8h9M17 8h3M4 16h3M11 16h9"/><circle cx="15" cy="8" r="2"/><circle cx="9" cy="16" r="2"/>
</svg>`;

const panel = document.createElement('fieldset');
panel.id = 'quality';
panel.innerHTML = '<legend>画質</legend>' + Object.entries(levels).map(([key, { name, note }]) => `
  <label>
    <input type="radio" name="quality" value="${key}" ${key === level ? 'checked' : ''}>
    <span>${name}<small>${note}</small></span>
  </label>`).join('');
panel.addEventListener('change', (event) => {
  level = event.target.value;
  apply(levels[level].detail);
  try { localStorage.setItem('quality', level); } catch { /* 保存できなくても、今は変わる */ }
});
addPanel(button, panel);
