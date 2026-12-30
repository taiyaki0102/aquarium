// 舞台：水の色、カメラ、レンダラー、光
import * as THREE from 'three';

// 水のかすみ：遠くの物ほど、その場所の背景の色に溶ける
THREE.ShaderChunk.fog_pars_vertex += '\nvarying vec4 seaScreen;';
THREE.ShaderChunk.fog_vertex += '\nseaScreen = gl_Position;';
THREE.ShaderChunk.fog_pars_fragment += '\nvarying vec4 seaScreen;';
THREE.ShaderChunk.fog_fragment = `
#ifdef USE_FOG
  vec2 seaUv = seaScreen.xy / seaScreen.w * 0.5 + 0.5;
  float seaD = distance(seaUv, vec2(0.645, 0.883)) * 0.914;
  vec3 seaColor = mix(vec3(0.68, 0.93, 0.95), vec3(0.18, 0.65, 0.81), smoothstep(0.0, 0.26, seaD));
  seaColor = mix(seaColor, vec3(0.04, 0.32, 0.59), smoothstep(0.26, 0.6, seaD));
  seaColor = mix(seaColor, vec3(0.01, 0.07, 0.23), smoothstep(0.6, 1.0, seaD));
  seaColor = pow(seaColor, vec3(2.2)); // 仕上げ係に渡す色の形式に直す
  float fogFactor = 1.0 - exp(-pow(max(vFogDepth - 0.8, 0.0) * 0.24, 1.5));
  gl_FragColor.rgb = mix(gl_FragColor.rgb, seaColor, fogFactor);
#endif`;

// 1. 舞台：物を置く空間
export const scene = new THREE.Scene();
const canvas = document.createElement('canvas');
canvas.width = 512;
canvas.height = 512;
const ctx = canvas.getContext('2d');

const gradient = ctx.createRadialGradient(330, 60, 0, 330, 60, 560);
gradient.addColorStop(0, '#aeeef2'); // 光の中心
gradient.addColorStop(0.26, '#2fa6cf');
gradient.addColorStop(0.6, '#0b5296');
gradient.addColorStop(1, '#02123a'); // 深い海
ctx.fillStyle = gradient;
ctx.fillRect(0, 0, 512, 512);

const seaTexture = new THREE.CanvasTexture(canvas);
seaTexture.colorSpace = THREE.SRGBColorSpace;
scene.background = seaTexture;
scene.fog = new THREE.Fog(0x1c78d0, 1, 9);

// 2. カメラ：どこから見るか
export const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.01, 50);
camera.position.z = 2;

// 3. レンダラー：絵を描く係
export const renderer = new THREE.WebGLRenderer();
// 描く細かさ。スマホは画面が小さく目に近いので、細かく描く。PCは1.5で見た目はほぼ同じ
const phone = Math.min(screen.width, screen.height) < 600;
renderer.setPixelRatio(Math.min(devicePixelRatio, phone ? 2.5 : 1.5));
document.body.appendChild(renderer.domElement);

// 光：これがないと魚が真っ黒になる
scene.add(new THREE.HemisphereLight(0x3aa8d8, 0x04163f, 1.1));
const light = new THREE.DirectionalLight(0x7fe4ff, 3.0);
light.position.set(0.5, 2, 1);
scene.add(light);
