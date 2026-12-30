// マンタ
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { asset, clock, random } from './shared.js';
import { scene } from './stage.js';

// マンタ
const mantaGltf = await new GLTFLoader().loadAsync(asset('manta/manta.glb'));
const ahead = new THREE.Vector3(); // 少し先の位置

class Manta {
  constructor() {
    this.object = new THREE.Group(); // 位置と向きを動かす入れ物
    this.object.add(mantaGltf.scene);
    this.object.scale.setScalar(0.006); // モデルがcm単位なので小さくする
    this.object.traverse((o) => { o.frustumCulled = false; });
    scene.add(this.object);

    // モデルに入っている羽ばたきを再生する
    this.mixer = new THREE.AnimationMixer(mantaGltf.scene);
    this.mixer.clipAction(mantaGltf.animations[0]).play();
    this.reset();
    this.wait = 2; // 最初は2秒で出てくる
  }

  // 画面の外に戻し、向き・高さ・待ち時間を決め直す
  reset() {
    this.side = Math.random() < 0.5 ? 1 : -1; // 1なら右へ、-1なら左へ
    this.x = -this.side * 4.5;
    this.height = random(0, 0.5);
    this.phase = random(0, 6);
    this.wait = random(5, 15);
    this.object.position.set(this.x, 0, -1.7);
  }

  // xの場所での、通り道の位置
  path(x, target) {
    target.set(
      x,
      this.height + Math.sin(x * 0.8 + this.phase) * 0.25,
      -1.6 + Math.sin(x * 0.6 + this.phase) * 0.5
    );
  }

  update(dt) {
    this.mixer.update(dt);
    if (this.wait > 0) {
      this.wait -= dt;
      return;
    }
    this.x += this.side * 0.4 * dt;
    this.path(this.x, this.object.position);
    this.path(this.x + this.side * 0.1, ahead);
    this.object.lookAt(ahead);
    this.object.rotateZ(this.side * (0.45 + Math.sin(clock.value * 0.3) * 0.25)); // 体を傾ける
    if (Math.abs(this.x) > 4.6) this.reset();
  }
}

export const manta = new Manta();
