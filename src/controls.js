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
