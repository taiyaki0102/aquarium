// 仕上げ：描いた絵を加工して画面に出す
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { CopyShader } from 'three/addons/shaders/CopyShader.js';
import { FullScreenQuad, Pass } from 'three/addons/postprocessing/Pass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { daytime } from './daytime.js';
import { clock } from './shared.js';
import { camera, renderer, scene } from './stage.js';

export const composer = new EffectComposer(renderer);

// 海を描く。輪郭をなめらかにする処理（samples）は重いので、ここだけで使う
const seaTarget = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 2 });
const copyQuad = new FullScreenQuad(new THREE.ShaderMaterial({ ...CopyShader, depthTest: false, depthWrite: false }));
copyQuad.material.uniforms = { tDiffuse: { value: seaTarget.texture }, opacity: { value: 1 } };
class SeaPass extends Pass {
  constructor() {
    super();
    this.needsSwap = false; // 読む側の絵に直接わたす
  }

  setSize(width, height) {
    seaTarget.setSize(width, height);
  }

  render(renderer, writeBuffer, readBuffer) {
    renderer.setRenderTarget(seaTarget);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(readBuffer);
    copyQuad.render(renderer);
  }
}
composer.addPass(new SeaPass());

// 明るい所をにじませる
const bloom = new UnrealBloomPass(
  new THREE.Vector2(innerWidth, innerHeight),
  0.35, // にじみの強さ
  0.7,  // 広がり
  1.0   // これより明るい所だけにじむ
);
composer.addPass(bloom);

// 差し込む光：太陽へ向かって明るさを集める。魚が光をさえぎると影の筋になる
// ぼんやりした光なので、縦横1/4の小さい絵で計算して軽くする
const shaftTarget = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
const shaftQuad = new FullScreenQuad(new THREE.ShaderMaterial({
  uniforms: { tDiffuse: { value: null }, time: clock },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy, 0.0, 1.0);
    }
  `,
  fragmentShader: `
    varying vec2 vUv;
    uniform sampler2D tDiffuse;
    uniform float time;
    void main() {
      float noise = fract(sin(dot(gl_FragCoord.xy + fract(time) * 100.0, vec2(12.9898, 78.233))) * 43758.5453);
      vec2 stepUv = (vec2(0.645, 1.0) - vUv) * 0.75 / 20.0;
      vec2 p = vUv + stepUv * noise;
      float shaft = 0.0;
      float weight = 1.0;
      for (int i = 0; i < 20; i++) {
        float green = sRGBTransferOETF(texture2D(tDiffuse, p)).g; // 画面用の明るさに直す
        shaft += smoothstep(0.62, 1.0, green) * weight;
        weight *= 0.96;
        p += stepUv;
      }
      gl_FragColor = vec4(shaft / 20.0, 0.0, 0.0, 1.0);
    }
  `,
}));
class ShaftPass extends Pass {
  constructor() {
    super();
    this.needsSwap = false; // 元の絵は変えず、光だけを別の絵に描く
  }

  setSize(width, height) {
    shaftTarget.setSize(Math.ceil(width / 4), Math.ceil(height / 4));
  }

  render(renderer, writeBuffer, readBuffer) {
    shaftQuad.material.uniforms.tDiffuse.value = readBuffer.texture;
    renderer.setRenderTarget(shaftTarget);
    shaftQuad.render(renderer);
  }
}
composer.addPass(new ShaftPass());

// 映画のような仕上げ：差し込む光を足し、明暗とフィルムの粒を付ける
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, tShaft: { value: null }, time: { value: 0 }, deep: { value: null }, sun: { value: null }, shaftPower: { value: 0 }, warm: { value: 0 } },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    varying vec2 vUv;
    uniform sampler2D tDiffuse;
    uniform sampler2D tShaft;
    uniform vec3 deep, sun;
    uniform float shaftPower, warm;
    uniform float time;
    float grain(vec2 p) {
      return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
    }
    void main() {
      // 時刻に合わせて色を変える。太陽の近くと深い所で、違う色にする
      float depth = smoothstep(0.05, 0.75, distance(vUv, vec2(0.645, 1.0)));
      vec3 tint = mix(sun, deep, depth);
      vec4 sea = texture2D(tDiffuse, vUv);
      vec3 sunset = vec3(1.0, 0.24, 0.07) * min(sea.g, 1.5) * warm * (1.0 - depth * 0.75);
      sea.rgb = sea.rgb * tint + sunset;
      vec3 color = sRGBTransferOETF(sea).rgb; // 画面用の色に直す
      float noise = grain(gl_FragCoord.xy + fract(time) * 100.0);

      color += vec3(0.2, 0.75, 0.9) * sqrt(sun) * texture2D(tShaft, vUv).r * 0.42 * shaftPower;

      // 明るい所はより明るく、暗い所はより暗く
      color = clamp(color, 0.0, 1.0);
      color = mix(color, color * color * (3.0 - 2.0 * color), 0.55);

      // 光から遠いほど深い闇に沈める
      float away = distance(vUv, vec2(0.6, 0.75));
      color *= mix(vec3(1.0), vec3(0.22, 0.36, 0.55), smoothstep(0.25, 0.95, away));

      color += (noise - 0.5) * 0.025; // フィルムの粒
      gl_FragColor = vec4(color, 1.0);
    }
  `,
});
grade.uniforms.time = clock;
grade.uniforms.deep = daytime.deep;
grade.uniforms.sun = daytime.sun;
grade.uniforms.shaftPower = daytime.shaft;
grade.uniforms.warm = daytime.warm;
grade.uniforms.tShaft.value = shaftTarget.texture;
composer.addPass(grade);

// 画面の大きさに合わせる
function resize() {
  const ratio = renderer.getPixelRatio();
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight, false); // 見た目の大きさはCSSで決める
  composer.setSize(innerWidth, innerHeight);
  // にじみはぼかすので、半分の細かさで十分（一番重い処理）
  bloom.setSize(innerWidth * ratio * 0.5, innerHeight * ratio * 0.5);
}
addEventListener('resize', resize);
resize();

// とても遅いスマホでは、描く細かさを少しずつ下げる
let time = -3; // 始まってすぐは重いので、3秒待ってから測る
let frames = 0;
export function watchSpeed(dt) {
  const ratio = renderer.getPixelRatio();
  if (ratio <= 1.5) return;
  time += dt;
  if (time > 0) frames++;
  if (time < 3) return;
  if (frames / time < 26) { // 省電力モードの30fpsでは下げない
    renderer.setPixelRatio(Math.max(ratio - 0.5, 1.5));
    composer.setPixelRatio(renderer.getPixelRatio());
    resize();
  }
  time = 0;
  frames = 0;
}
