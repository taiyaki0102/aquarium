// 頭の上にゆらめく水面
import * as THREE from 'three';
import { clock } from './shared.js';
import { scene } from './stage.js';

const material = new THREE.ShaderMaterial({
  uniforms: { time: clock },
  transparent: true,
  depthWrite: false,
  side: THREE.DoubleSide,
  blending: THREE.AdditiveBlending, // 後ろの色に光を足す
  vertexShader: `
    varying vec3 seaPos;
    void main() {
      vec4 world = modelMatrix * vec4(position, 1.0);
      seaPos = world.xyz;
      gl_Position = projectionMatrix * viewMatrix * world;
    }
  `,
  fragmentShader: `
    varying vec3 seaPos;
    uniform float time;
    float wave(vec2 p, float t) {
      p += sin(p.yx * 1.3 + t) * 0.7;
      p += sin(p.yx * 2.1 - t * 1.2) * 0.4;
      return 1.0 - abs(sin(p.x) + sin(p.y)) * 0.5;
    }
    void main() {
      vec2 p = seaPos.xz * vec2(1.6, 2.2);
      float light = pow(wave(p, time * 0.5), 3.0) + pow(wave(p.yx * 1.7 + 4.0, time * 0.7), 4.0);
      // 太陽の近くほど明るく、遠くはかすませる
      float sun = exp(-pow((seaPos.x - 1.3) * 0.38, 2.0));
      float far = exp(-max(-seaPos.z - 2.0, 0.0) * 0.28);
      gl_FragColor = vec4(vec3(0.45, 0.9, 1.0) * light * (0.12 + sun) * far * 0.3, 1.0);
    }
  `,
});

const surface = new THREE.Mesh(new THREE.PlaneGeometry(30, 16), material);
surface.rotation.x = Math.PI / 2; // 下から見上げる向きに寝かせる
surface.position.set(0, 1.9, -8);
scene.add(surface);
