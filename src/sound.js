// 海の音。水中の録音が主役で、波とポコポコという泡をその場で作って重ねる
import { controls } from './controls.js';
import { daytime } from './daytime.js';
import { asset, random } from './shared.js';

// 音量。大きすぎたら、数字を小さくする（0にすると消える）
const PHONE = matchMedia('(pointer: coarse)').matches; // 指で触る機械は、スピーカーが小さい
const VOLUME = PHONE ? 1 : 0.45; // 全体
const RECORD = 0.35; // 水中の録音
const WAVE = 0.4; // 波
const BUBBLE = 1; // ポコポコ
const FADE = 6; // 録音の場所を切り替える時、重ねる秒数

let audio; // ボタンを押すまで作らない（ブラウザの決まりで、勝手に音は出せない）
let master;
let room; // 泡の音の出口（ここで響きが付く）
let noise; // 波の音のもとになる雑音
let sea; // 波の音の出口
const decks = []; // 録音の再生機2台。交代で鳴らす
let playing = 1; // 鳴っている再生機の番号
let nextPart = 0;
let on = false;
let rest; // 音を消した後、計算も止めるためのタイマー
let nextBubble = 0;
let nextString = 0;
let nextWave = 0;

function start() {
  audio = new AudioContext();
  master = audio.createGain();
  master.gain.value = 0;
  // 急に大きな音にならないよう、最後にやわらかく押さえる
  const soft = audio.createDynamicsCompressor();
  soft.threshold.value = -20;
  soft.ratio.value = 4;
  master.connect(soft).connect(audio.destination);

  // 泡の角を取り、耳に刺さる高い音を消す
  room = audio.createBiquadFilter();
  room.type = 'lowpass';
  room.frequency.value = 2200;
  const bubbles = audio.createGain();
  bubbles.gain.value = BUBBLE;
  bubbles.connect(master);
  room.connect(bubbles);

  // 水に包まれているような、短くやわらかい響き
  const length = Math.floor(audio.sampleRate * 1.4);
  const echo = audio.createBuffer(2, length, audio.sampleRate);
  for (let side = 0; side < 2; side++) {
    const data = echo.getChannelData(side);
    for (let i = 0; i < length; i++) data[i] = random(-1, 1) * (1 - i / length) ** 4;
  }
  const reverb = audio.createConvolver();
  reverb.buffer = echo;
  const wet = audio.createGain();
  wet.gain.value = 0.22;
  room.connect(reverb).connect(wet).connect(bubbles);

  // 波のもと：高い音ほど小さい、耳にやわらかい雑音（ピンクノイズ）
  noise = audio.createBuffer(2, audio.sampleRate * 12, audio.sampleRate);
  for (let side = 0; side < 2; side++) {
    const data = noise.getChannelData(side);
    let a = 0, b = 0, c = 0;
    for (let i = 0; i < data.length; i++) {
      const white = random(-1, 1);
      a = 0.99765 * a + white * 0.099;
      b = 0.963 * b + white * 0.2965;
      c = 0.57 * c + white * 1.0527;
      data[i] = (a + b + c + white * 0.1848) * 0.2;
    }
  }
  sea = audio.createBiquadFilter();
  sea.type = 'highpass'; // 「ゴー」という低い音を消す
  sea.frequency.value = 260;
  const waves = audio.createGain();
  waves.gain.value = WAVE;
  sea.connect(waves).connect(master);

  // 水中の録音：「ゴー」という低い音を2回通して削る
  const cut = audio.createBiquadFilter();
  cut.type = 'highpass';
  cut.frequency.value = 220;
  const cutAgain = audio.createBiquadFilter();
  cutAgain.type = 'highpass';
  cutAgain.frequency.value = 220;
  const record = audio.createGain();
  record.gain.value = RECORD;
  cut.connect(cutAgain).connect(record).connect(master);
  for (let i = 0; i < 2; i++) {
    const player = new Audio(asset('sound/underwater.m4a'));
    player.loop = true;
    const gain = audio.createGain();
    gain.gain.value = 0;
    audio.createMediaElementSource(player).connect(gain).connect(cut);
    decks.push({ player, gain });
  }
}

function resume() {
  audio.resume();
  // 録音が読み込めなくても、波と泡だけで続ける
  for (const { player } of decks) player.play().catch(() => {});
}

function pause() {
  audio.suspend();
  for (const { player } of decks) player.pause();
}

// 録音の別の場所へ、ゆっくり重ねながら移る（くり返しに聞こえないように）
const fadeIn = Float32Array.from({ length: 64 }, (_, i) => Math.sin((i / 63) * Math.PI / 2));
const fadeOut = fadeIn.slice().reverse();
function changePart(now) {
  const next = decks[1 - playing];
  if (next.player.readyState < 1) return; // まだ読み込み中
  const last = decks[playing];
  const length = random(35, 60);
  next.player.currentTime = random(3, next.player.duration - length - FADE - 5);
  next.gain.gain.setValueCurveAtTime(fadeIn, now + 0.5, FADE);
  if (nextPart) last.gain.gain.setValueCurveAtTime(fadeOut, now + 0.5, FADE);
  playing = 1 - playing;
  nextPart = now + length;
}

// 波1つ：「ザザー」と寄せて、「サー…」と引いていく
function swell(time, volume) {
  const rise = random(2.2, 3.6);
  const fall = random(5, 8);
  const end = time + rise + fall;
  const peak = time + rise;

  const source = audio.createBufferSource();
  source.buffer = noise;
  source.loop = true;
  const tone = audio.createBiquadFilter();
  tone.type = 'lowpass'; // 寄せると明るく、引くとこもった音になる
  tone.frequency.setValueAtTime(450, time);
  tone.frequency.exponentialRampToValueAtTime(random(1900, 3000), peak);
  tone.frequency.exponentialRampToValueAtTime(500, end);
  const gain = audio.createGain();
  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.exponentialRampToValueAtTime(volume, peak);
  gain.gain.exponentialRampToValueAtTime(volume * 0.3, peak + fall * 0.45);
  gain.gain.exponentialRampToValueAtTime(0.0001, end);
  const pan = audio.createStereoPanner(); // 左右にゆっくり流れる
  const side = random(-0.45, 0.45);
  pan.pan.setValueAtTime(side, time);
  pan.pan.linearRampToValueAtTime(-side, end);

  source.connect(tone).connect(gain).connect(pan).connect(sea);
  source.start(time, random(0, 11)); // 毎回ちがう所から鳴らす
  source.stop(end);
  source.onended = () => pan.disconnect(); // 使い終わったら片付ける
  return rise + fall;
}

// 泡1つ：少し高くなりながら、すぐ消える丸い音
function pop(time, pitch, volume, side) {
  const tone = audio.createOscillator();
  const gain = audio.createGain();
  const pan = audio.createStereoPanner();
  const length = 0.05 + 28 / pitch; // 大きい（低い）泡ほど長く響く
  pan.pan.value = side;
  tone.frequency.setValueAtTime(pitch, time);
  tone.frequency.exponentialRampToValueAtTime(pitch * random(1.25, 1.7), time + length);
  gain.gain.setValueAtTime(0, time);
  gain.gain.linearRampToValueAtTime(volume, time + 0.006); // 「プチッ」と鳴らない、やわらかい出だし
  gain.gain.setTargetAtTime(0, time + 0.006, length * 0.28);
  tone.connect(gain).connect(pan).connect(room);
  tone.start(time);
  tone.stop(time + length * 2.2);
  tone.onended = () => pan.disconnect(); // 使い終わったら片付ける
}

// 「ポコポコポコ…」と、上がっていく泡の列
function popString(time) {
  const count = Math.floor(random(4, 10));
  let pitch = random(280, 480);
  let side = random(-0.7, 0.7);
  for (let i = 0; i < count; i++) {
    pop(time, pitch * random(0.9, 1.12), random(0.05, 0.1) * (1 - (i / count) * 0.6), side);
    pitch *= random(1.02, 1.12);
    side = Math.max(-0.9, Math.min(0.9, side + random(-0.12, 0.12)));
    time += random(0.09, 0.2);
  }
}

// 音のボタン
const button = document.createElement('button');
button.type = 'button';
const icon = (waves) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/>${waves}</svg>`;
function showState() {
  button.setAttribute('aria-label', on ? '海の音を消す' : '海の音を出す');
  button.innerHTML = icon(on ? '<path d="M15 9a4 4 0 0 1 0 6M17.5 6.5a8 8 0 0 1 0 11"/>' : '<path d="M15.5 9.5l5 5M20.5 9.5l-5 5"/>');
}
button.addEventListener('click', () => {
  on = !on;
  if (!audio) start();
  clearTimeout(rest);
  if (on) resume();
  else rest = setTimeout(pause, 2000);
  master.gain.cancelScheduledValues(audio.currentTime);
  master.gain.setTargetAtTime(on ? VOLUME : 0, audio.currentTime, on ? 1.2 : 0.3); // ふわっと変える
  showState();
});
showState();
controls.append(button);

// 別のタブを見ている間は止める
document.addEventListener('visibilitychange', () => {
  if (!audio) return;
  if (document.hidden) pause();
  else if (on) resume();
});

export function updateSound() {
  if (!on || audio.state !== 'running') return;
  const now = audio.currentTime;
  const night = daytime.night.value; // 夜は波も泡も静かに
  if (now > nextPart) changePart(now);
  if (now > nextWave) {
    // 前の波が消える前に次の波が来るので、音がとぎれない
    const length = swell(now + 0.03, random(0.22, 0.42) * (1 - night * 0.35));
    nextWave = now + length * random(0.45, 0.7);
  }
  if (now > nextBubble) {
    // 波の間に、ぽつぽつ鳴る小さな泡
    pop(now + 0.03, random(260, 620), random(0.03, 0.08), random(-0.8, 0.8));
    nextBubble = now + random(0.7, 2.6) * (1 + night * 0.6);
  }
  if (now > nextString) {
    if (nextString) popString(now + 0.03); // 始めてすぐは鳴らさない
    nextString = now + random(7, 15) * (1 + night * 0.6);
  }
}
