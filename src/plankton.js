// 夜に青く光るプランクトン。マンタや指が近づくと強く光る
import * as THREE from 'three';
import { daytime } from './daytime.js';
import { manta } from './manta.js';
import { pointAt, pointer } from './pointer.js';
import { clock, random } from './shared.js';
import { renderer, scene } from './stage.js';

const COUNT = 5000;
const places = new Float32Array(COUNT * 3);
const seeds = new Float32Array(COUNT);
for (let i = 0; i < COUNT; i++) {
  places.set([random(-3.6, 3.6), random(-1.25, 1.7), random(-3.6, 0.6)], i * 3);
  seeds[i] = random(0, 100);
}
const geometry = new THREE.BufferGeometry();
geometry.setAttribute('position', new THREE.BufferAttribute(places, 3));
geometry.setAttribute('seed', new THREE.BufferAttribute(seeds, 1));

const touch = { value: new THREE.Vector3() }; // 指している所
const touchPower = { value: 0 };
const material = new THREE.ShaderMaterial({
  uniforms: {
    time: clock,
    night: daytime.night,
    manta: { value: manta.object.position },
    touch,
    touchPower,
    size: { value: 1 },
  },
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  vertexShader: `
    attribute float seed;
    uniform float time, night, touchPower, size;
    uniform vec3 manta, touch;
    varying float glow;
    void main() {
      vec3 p = position;
      p.x += sin(time * 0.11 + seed) * 0.12;
      p.y += sin(time * 0.17 + seed * 1.7) * 0.08;
      // ふだんは、ときどき弱くまたたく
      float blink = pow(max(sin(time * (0.25 + fract(seed) * 0.4) + seed), 0.0), 12.0) * 0.35;
      // 水が動いた所だけ、強く光る
      float wake = 1.0 - smoothstep(0.15, 0.95, length((p - manta) * vec3(1.0, 1.0, 0.7)));
      float finger = (1.0 - smoothstep(0.0, 0.55, length(p.xy - touch.xy))) * touchPower;
      float flicker = 0.55 + 0.45 * sin(time * 5.0 + seed * 9.0);
      glow = night * (blink + (wake + finger) * flicker);
      vec4 view = viewMatrix * vec4(p, 1.0);
      gl_PointSize = size * (0.6 + fract(seed * 3.7)) / -view.z;
      gl_Position = projectionMatrix * view;
    }
  `,
  fragmentShader: `
    varying float glow;
    void main() {
      float d = length(gl_PointCoord - 0.5) * 2.0;
      float dot = pow(max(1.0 - d, 0.0), 2.0);
      gl_FragColor = vec4(vec3(0.9, 7.0, 9.0) * dot * glow, 1.0); // 夜の暗さに負けない強い光
    }
  `,
});
const plankton = new THREE.Points(geometry, material);
plankton.frustumCulled = false;
scene.add(plankton);

export function updatePlankton() {
  plankton.visible = daytime.night.value > 0.01; // 昼は描かない
  if (!plankton.visible) return;
  pointAt(-1.7, touch.value);
  touchPower.value = pointer.power;
  material.uniforms.size.value = innerHeight * renderer.getPixelRatio() * 0.028;
}
