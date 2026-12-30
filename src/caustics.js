// 岩や砂にゆらめく光の模様
// 使い方：material.onBeforeCompile = caustics;
import { clock } from './shared.js';

export const caustics = (shader) => {
  shader.uniforms.swimTime = clock;

  // 頂点シェーダー：海の中での位置を、次に渡す
  shader.vertexShader = 'varying vec3 seaPos;\n' + shader.vertexShader.replace(
    '#include <begin_vertex>',
    `#include <begin_vertex>
    vec4 worldPoint = vec4(position, 1.0);
    #ifdef USE_INSTANCING
      worldPoint = instanceMatrix * worldPoint; // まとめて描く物は、1つずつの場所を使う
    #endif
    seaPos = (modelMatrix * worldPoint).xyz;`
  );

  // フラグメントシェーダー：色に光の模様を足す
  shader.fragmentShader = `
    varying vec3 seaPos;
    uniform float swimTime;
    float ripple(vec2 p, float t) {
      p += sin(p.yx * 1.7 + t) * 0.6;
      p += sin(p.yx * 2.3 - t * 1.3) * 0.35;
      float line = abs(sin(p.x * 2.0) + sin(p.y * 2.0)) * 0.5;
      return pow(1.0 - line, 3.0);
    }
  ` + shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    `float up = inverseTransformDirection(normal, viewMatrix).y;
    vec2 p = vec2(seaPos.x + seaPos.y * 0.3, seaPos.z - seaPos.y) * 5.0;
    float lightAmount = ripple(p, swimTime) + ripple(p.yx * 1.4 + 3.0, swimTime * 0.8);
    // 光が差す場所と、影になる場所のむら
    float pool = sin(seaPos.x * 1.1 + swimTime * 0.12) + sin(seaPos.z * 1.3 - seaPos.x * 0.7 - swimTime * 0.09);
    pool = smoothstep(-1.2, 1.5, pool);
    outgoingLight *= mix(0.3, 1.1, pool);
    lightAmount *= mix(0.25, 1.7, pool);
    outgoingLight += vec3(0.3, 0.9, 1.0) * lightAmount * smoothstep(0.0, 0.9, up) * 0.3;
    #include <opaque_fragment>`
  );
};
