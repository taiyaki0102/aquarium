// 右下の操作ボタンを入れる場所。しばらく触らないと消える
import './controls.css';

export const controls = document.createElement('div');
controls.id = 'controls';
document.body.append(controls);

let timer;
function wake() {
  document.body.classList.remove('calm');
  clearTimeout(timer);
  timer = setTimeout(() => document.body.classList.add('calm'), 3500);
}
addEventListener('pointermove', wake);
addEventListener('pointerdown', wake);
addEventListener('keydown', wake);
wake();

// ボタンを押すと開く、小さな板。開くのは1つだけ
const panels = [];
function open(target) {
  for (const { button, panel } of panels) {
    const yes = panel === target;
    panel.classList.toggle('open', yes);
    button.setAttribute('aria-expanded', String(yes));
  }
}
export function addPanel(button, panel) {
  panel.classList.add('panel');
  button.setAttribute('aria-expanded', 'false');
  button.setAttribute('aria-controls', panel.id);
  button.addEventListener('click', () => open(panel.classList.contains('open') ? null : panel));
  panels.push({ button, panel });
  controls.append(panel, button);
}
addEventListener('keydown', (event) => {
  const now = panels.find(({ panel }) => panel.classList.contains('open'));
  if (event.key !== 'Escape' || !now) return;
  open(null);
  now.button.focus();
});
addEventListener('pointerdown', (event) => {
  if (!controls.contains(event.target)) open(null); // 海を触ったら閉じる
});
