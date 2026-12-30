// どのファイルからも使う、小さな道具

// 始まってからの秒数。シェーダーにもこのまま渡す
export const clock = { value: 0 };

export const random = (min, max) => min + Math.random() * (max - min);

// 真ん中が出やすい乱数
export const randomCenter = (size) => (random(-1, 1) + random(-1, 1) + random(-1, 1)) / 3 * size;
