// 重复执行某个动作 n 次。
// 比如 times(3, fn) 就会执行 fn(0)、fn(1)、fn(2)。
export default function times(n: number, f: (index: number) => void): void {
  for (let i = 0; i < n; i++) {
    f(i)
  }
}
