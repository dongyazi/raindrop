// 创建一个新的 canvas 画布。
// 你可以把 canvas 想成一张空白纸，后面所有水滴都会画在这种“纸”上。
export default function createCanvas(width: number, height: number): HTMLCanvasElement {
  let canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  return canvas
}
