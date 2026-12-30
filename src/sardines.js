// イワシの群れ
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { avoid } from './avoid.js';
import { manta } from './manta.js';
import { pointAt, pointer } from './pointer.js';
import { asset, clock, random, randomCenter } from './shared.js';
import { camera, scene } from './stage.js';

const EDGE = 4.7; // 群れの端。横長の画面でも見えない位置にする

// xの場所での、波の高さを返す
const wave = (x) =>  
  0.3 + // 全体を上げて、岩を避ける
  Math.sin(x * 1.5 + clock.value * 0.3) * 0.35 + // 大きな波
  Math.sin(x * 2.3 - clock.value * 0.2) * 0.12; // 小さな波

// 奥行きのうねり
const depth = (x) => Math.sin(x * 0.9 + clock.value * 0.2) * 0.8;
// 帯の太さ (0.2~1.2倍)
const thickness = (x) => 0.7 + Math.sin(x * 1.1 - clock.value * 0.25) * 0.5;

// 軽いイワシの形を読み込む
const COUNT = 3500;
const gltf = await new GLTFLoader().loadAsync(asset('fish/maiwashi_lo.glb'));
let model;
gltf.scene.traverse((o) => { if (o.isMesh) model = o;});
model.geometry.rotateY(-Math.PI / 2); //頭の向きを揃える
model.material.transparent = false;
model.material.alphaTest = 0.5; // ひれの透明な部分を描かない

// 尾を振らせる
model.material.onBeforeCompile = (shader) => {
  shader.uniforms.swimTime = clock;
  shader.vertexShader = 'uniform float swimTime;\nattribute float seed;\n' +
  shader.vertexShader.replace(
    '#include <begin_vertex>',
    `#include <begin_vertex>
    float tail = 1.0 - smoothstep(-0.1, 0.05, position.z);
    float phase = seed * 1.7;
    transformed.x += sin(position.z * 30.0 + swimTime * 15.0 + phase) * 0.02 * tail;
    
    // 群れの中を走る光の波
    vec3 fishPos = instanceMatrix[3].xyz;
    float flash = sin(fishPos.x * 2.0 + fishPos.y * 1.5 + swimTime * 1.2 + sin(phase) * 0.8);
    glint = pow(max(flash, 0.0), 6.0);`
  );
  shader.vertexShader = 'varying float glint;\n' + shader.vertexShader;

  // 光の波が来た魚を、銀色に明るくする
  shader.fragmentShader = 'varying float glint;\n' + shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    `outgoingLight *= 1.0 + glint * 7.0;
    #include <opaque_fragment>`
  );
};

// 同じ形をまとめて描く
const crowd = new THREE.InstancedMesh(model.geometry, model.material, COUNT);
crowd.frustumCulled = false;
// 魚ごとの番号。尾の振り方をずらすのに使う
const seeds = new THREE.InstancedBufferAttribute(new Float32Array(COUNT), 1);
seeds.setUsage(THREE.DynamicDrawUsage);
crowd.geometry.setAttribute('seed', seeds);
scene.add(crowd);

// 1匹ずつのデータ
const crowdData = [];
for (let i = 0; i < COUNT; i++) {
  crowdData.push({
    x: random(-EDGE, EDGE),
    y: randomCenter(1.0), // 波の道からのずれ
    z: -1.7 + randomCenter(1.3), // -1.7を中心に散らばる
    speed: random(0.3, 0.4),
    calm: random(0.5, 1.6), // 群れへ戻る速さ。1匹ずつ変えて、ばらばらに戻す
    offset: new THREE.Vector3(), // 本来の場所からのずれ
    drift: new THREE.Vector3(), // ずれの勢い
  });
}

const dummy = new THREE.Object3D(); // 位置と向きの計算用
dummy.scale.setScalar(0.55);
const ahead = new THREE.Vector3(); // 進む向き
const escape = new THREE.Vector3(); // よけたい方向と距離
const finger = new THREE.Vector3(); // 指している所

export function updateCrowd(dt) {
  // カメラに映る範囲（1離れた所での、横と縦の半分の長さ）
  const viewY = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const viewX = viewY * camera.aspect;
  let shown = 0; // 画面に映る魚の数

  for (let i = 0; i < COUNT; i++) {
    const f = crowdData[i];
    f.x -= f.speed * dt;
    if (f.x <= -EDGE) {
      f.x = EDGE;
      f.offset.set(0, 0, 0);
      f.drift.set(0, 0, 0);
    }

    // 群れの中での本来の場所
    dummy.position.set(
      f.x,
      wave(f.x) + f.y * thickness(f.x),
      depth(f.x) + f.z
    );

    // 本来の場所から、少し先への向き
    const nx = f.x - 0.1;
    ahead.set(nx, wave(nx) + f.y * thickness(nx), depth(nx) + f.z).sub(dummy.position);

    // ばねのように動かす。怖いと素早く逃げ、落ち着くとゆっくり戻る
    escape.set(0, 0, 0);
    let fear = avoid(dummy.position, manta.object.position, 1.2, 1, escape); // 1.2より近いと逃げる
    if (pointer.power > 0.01) {
      pointAt(dummy.position.z, finger); // 魚と同じ奥行きで比べる
      fear = Math.max(fear, avoid(dummy.position, finger, 0.75, pointer.power, escape));
    }
    const pull = f.calm + fear * 10;
    const brake = 2 * Math.sqrt(pull); // 行きすぎて揺れない強さ
    f.drift.addScaledVector(escape.sub(f.offset), pull * dt);
    f.drift.multiplyScalar(1 / (1 + brake * dt));
    f.drift.x = Math.min(f.drift.x, f.speed * 0.6); // 後ろ向きには泳がない
    f.offset.addScaledVector(f.drift, dt);
    dummy.position.add(f.offset);

    // 画面の外の魚は描かない（0.3は、魚の体とカメラのゆれの分の余裕）
    const far = camera.position.z - dummy.position.z;
    if (Math.abs(dummy.position.x - camera.position.x) > far * viewX + 0.3) continue;
    if (Math.abs(dummy.position.y - camera.position.y) > far * viewY + 0.3) continue;

    // 実際に進む方向へ頭を向ける
    ahead.multiplyScalar(f.speed / 0.1).add(f.drift).add(dummy.position);
    dummy.lookAt(ahead);
    dummy.updateMatrix();
    crowd.setMatrixAt(shown, dummy.matrix); // 映る魚だけを、前から詰めて登録
    seeds.setX(shown, i);
    shown++;
  }
  crowd.count = shown;
  seeds.needsUpdate = true;
  crowd.instanceMatrix.needsUpdate = true; // 変更をGPUに伝える
}
