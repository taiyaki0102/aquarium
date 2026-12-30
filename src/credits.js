// 使った素材の作者名。マンタは、公開する時に必ず表示する決まり（消さない）
import { addPanel } from './controls.js';

const button = document.createElement('button');
button.type = 'button';
button.setAttribute('aria-label', '素材の作者を見る');
button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 11.2v5M12 7.9v.1"/></svg>';

const link = (url, text) => `<a href="${url}" target="_blank" rel="noopener">${text}</a>`;

const credits = document.createElement('section');
credits.id = 'credits';
credits.setAttribute('aria-label', '素材の作者');
credits.innerHTML = `
  <h2>マンタ</h2>
  <p>
    ${link('https://sketchfab.com/3d-models/model-84b-manta-ray-swimming-73e539c7ac5940e5aad4c58257df9725', 'Model 84B - Manta Ray Swimming')}<br>
    作者：${link('https://sketchfab.com/DigitalLife3D', 'DigitalLife3D')}<br>
    ライセンス：${link('https://creativecommons.org/licenses/by-nc/4.0/', 'CC BY-NC 4.0')}<br>
    大きさと泳ぎ方を調整して使用
  </p>
  <h2>そのほか（CC0）</h2>
  <p>
    イワシ：${link('https://cda-social.github.io/aquarium/models-gallery.html', 'なちゃっと水族館')}<br>
    岩：${link('https://polyhaven.com/a/rock_face_01', 'Poly Haven')}<br>
    サンゴ：${link('https://3d.si.edu/', 'Smithsonian')}<br>
    水中の音：${link('https://freesound.org/people/DCSFX/sounds/366159/', 'DCSFX')}
  </p>`;
addPanel(button, credits);
