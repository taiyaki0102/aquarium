// 岩と砂に付くサンゴ（スミソニアン博物館の立体スキャン）
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { caustics } from './caustics.js';
import { findGround } from './seabed.js';
import { asset, random } from './shared.js';
import { scene } from './stage.js';

// 圧縮されたモデルを読むための道具
const loader = new GLTFLoader().setDRACOLoader(new DRACOLoader());

// ファイル名, 数, 大きさ, 根元を埋める深さ, 生きている時の色
const kinds = [
  { file: 'branch', count: 9, size: [0.14, 0.3], sink: 0.22, colors: ['#c0905f', '#a08a58', '#a87668'] },
  { file: 'bush', count: 11, size: [0.14, 0.3], sink: 0.15, colors: ['#b0727f', '#94708f', '#b0925f'] },
  { file: 'leaf', count: 8, size: [0.14, 0.3], sink: 0.12, colors: ['#8f9a55', '#a58a4c', '#7f8f6a'] },
  { file: 'brain', count: 6, size: [0.09, 0.2], sink: 0.4, colors: ['#8a9450', '#a08a55', '#6f8a62'] },
];

const up = new THREE.Vector3(0, 1, 0);
const dummy = new THREE.Object3D();
const color = new THREE.Color();

async function plant({ file, count, size, sink, colors }) {
  const gltf = await loader.loadAsync(asset(`coral/${file}.glb`));
  let model;
  gltf.scene.traverse((o) => { if (o.isMesh) model = o; });

  // 大きさを1にそろえ、根元を原点に置く（モデルごとに単位が違うため）
  const geometry = model.geometry;
  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  const center = box.getCenter(new THREE.Vector3());
  const length = box.getSize(new THREE.Vector3());
  geometry.translate(-center.x, -box.min.y - length.y * sink, -center.z);
  geometry.scale(...new Array(3).fill(1 / Math.max(length.x, length.y, length.z)));

  model.material.onBeforeCompile = (shader) => {
    caustics(shader);
    // 生きたサンゴは光を少し通すので、影の中でも色が残る
    shader.fragmentShader = shader.fragmentShader.replace(
      'float up = ',
      'outgoingLight += diffuseColor.rgb * vec3(0.22, 0.34, 0.42);\n    float up = '
    );
  };
  const corals = new THREE.InstancedMesh(geometry, model.material, count);
  corals.frustumCulled = false;
  for (let i = 0; i < count; i++) {
    const { point, normal } = findGround();
    dummy.position.copy(point);
    // 岩の傾きに少し合わせてから、好きな方を向かせる
    dummy.quaternion.setFromUnitVectors(up, normal.lerp(up, 0.5).normalize());
    dummy.rotateY(random(0, Math.PI * 2));
    const far = Math.min((2 - point.z) / 3, 1.7); // 奥の岩には、大きく育ったサンゴを付ける
    dummy.scale.setScalar(random(...size) * far);
    dummy.updateMatrix();
    corals.setMatrixAt(i, dummy.matrix);
    color.set(colors[Math.floor(random(0, colors.length))]).multiplyScalar(random(2.2, 3.6));
    corals.setColorAt(i, color);
  }
  scene.add(corals);
}

await Promise.all(kinds.map(plant));
