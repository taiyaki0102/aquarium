// 怖い物（マンタや指）をよける計算
// placeにいる魚が、dangerからどちらへどれだけずれたいかをoutに足す
// 戻り値は怖さ（0：平気 〜 1：すぐ近く）
export function avoid(place, danger, reach, power, out) {
  const dx = place.x - danger.x;
  const dy = place.y - danger.y;
  const dz = (place.z - danger.z) * 0.5;
  const d = Math.hypot(dx, dy, dz);
  if (d > reach || d === 0) return 0;
  const near = 1 - d / reach;
  const fear = near * near * (3 - 2 * near) * power; // 境目で急に変わらないよう、なめらかにする
  const push = (fear * 0.85) / d;
  out.x += dx * push * 0.4; // おもに上下へよける
  out.y += dy * push;
  out.z += dz * push * 0.4;
  return fear;
}
