// スマホを縦に持っている時だけ、横向きをそっとすすめる（1回だけ、数秒で消える）
import './hint.css';

const upright = matchMedia('(orientation: portrait) and (pointer: coarse)'); // 縦向きで、指で触る画面

function show() {
  if (!upright.matches) return;
  upright.removeEventListener('change', show); // 出すのは1回だけ

  const hint = document.createElement('p');
  hint.id = 'hint';
  hint.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/></svg>
    横にすると、海が広がります`;
  document.body.append(hint);
  hint.addEventListener('animationend', (event) => {
    if (event.target === hint) hint.remove(); // 消え終わったら片付ける
  });
  upright.addEventListener('change', () => hint.remove(), { once: true }); // 横にしたら、すぐ消す
}

upright.addEventListener('change', show);
show();
