// 仕上げ：描いた絵を加工して画面に出す
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { clock } from './shared.js';
import { camera, renderer, scene } from './stage.js';

// 仕上げ：明るい所をにじませる
const ratio = renderer.getPixelRatio();
export const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(
  innerWidth * ratio, innerHeight * ratio,
  { type: THREE.HalfFloatType, samples: 2 } // samples：輪郭をなめらかにする
));
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(
  new THREE.Vector2(innerWidth, innerHeight),
  0.35, // にじみの強さ
  0.7,  // 広がり
  1.0   // これより明るい所だけにじむ
);
composer.addPass(bloom);
composer.addPass(new OutputPass());

// 映画のような仕上げ：差し込む光、明暗、フィルムの粒
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, time: { value: 0 } },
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
    uniform float time;
    float grain(vec2 p) {
      return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
    }
    void main() {
      vec3 color = texture2D(tDiffuse, vUv).rgb;
      vec2 sun = vec2(0.645, 1.0);
      float noise = grain(gl_FragCoord.xy + fract(time) * 100.0);

      // 太陽へ向かって明るさを集める。魚が光をさえぎると影の筋になる
      vec2 stepUv = (sun - vUv) * 0.75 / 20.0;
      vec2 p = vUv + stepUv * noise;
      float shaft = 0.0;
      float weight = 1.0;
      for (int i = 0; i < 20; i++) {
        shaft += smoothstep(0.62, 1.0, texture2D(tDiffuse, p).g) * weight;
        weight *= 0.96;
        p += stepUv;
      }
      color += vec3(0.2, 0.75, 0.9) * shaft / 20.0 * 0.42;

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
composer.addPass(grade);

// 画面の大きさに合わせる
function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  composer.setSize(innerWidth, innerHeight);
  // にじみはぼかすので、半分の細かさで十分（一番重い処理）
  bloom.setSize(innerWidth * ratio * 0.5, innerHeight * ratio * 0.5);
}
addEventListener('resize', resize);
resize();
