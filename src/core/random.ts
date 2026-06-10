// 生成一个随机数字。
// 用法例子：
// random() 表示 0 到 1 之间随机一个数。
// random(10) 表示 0 到 10 之间随机一个数。
// random(10, 20) 表示 10 到 20 之间随机一个数。
export function random(from?: number, to?: number, interpolation?: (n: number) => number): number {
  let start: number
  let end: number
  let interp: (n: number) => number

  if (from === undefined) {
    start = 0
    end = 1
  } else if (from !== undefined && to === undefined) {
    end = from
    start = 0
  } else {
    start = from!
    end = to!
  }

  const delta = end - start

  if (interpolation === undefined) {
    interp = (n: number) => n
  } else {
    // interpolation 可以改变随机结果的分布。
    // 比如让小水滴更容易生成小尺寸，而不是大小完全平均。
    interp = interpolation
  }

  return start + interp(Math.random()) * delta
}

// 按概率判断一件事会不会发生。
// chance(0.3) 大概就是“有 30% 的机会发生”。
export function chance(c: number): boolean {
  return random() <= c
}
