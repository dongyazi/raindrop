import * as WebGL from "./webgl"
import GL from "./gl-obj"
import createCanvas from "./create-canvas"
import { vertShader, fragShader } from "./shaders"

interface RainRendererOptions {
  renderShadow?: boolean
  minRefraction?: number
  maxRefraction?: number
  brightness?: number
  alphaMultiply?: number
  alphaSubtract?: number
  parallaxBg?: number
  parallaxFg?: number
}

interface TextureItem {
  name: string
  img: HTMLImageElement | HTMLCanvasElement
}

/**
 * RainRenderer 的默认设置。
 * 这些数字会影响水滴看起来亮不亮、透明不透明、折射强不强。
 *
 * renderShadow: 要不要画水滴阴影。
 * minRefraction / maxRefraction: 水滴把背景“扭曲”得有多明显。
 * brightness: 画面整体亮一点还是暗一点。
 * alphaMultiply / alphaSubtract: 控制水滴透明度。
 * parallaxBg / parallaxFg: 鼠标移动时，前景和背景跟着动多少。
 */
const defaultOptions: Required<RainRendererOptions> = {
  renderShadow: false, // 是否渲染水滴阴影
  minRefraction: 256, // 折射最小值
  maxRefraction: 512, // 折射最大值
  brightness: 1, // 亮度系数
  alphaMultiply: 20, // alpha 通道乘法系数
  alphaSubtract: 5, // alpha 通道减法系数
  parallaxBg: 5, // 背景视差系数
  parallaxFg: 20, // 前景视差系数
}

// RainRenderer 是“最终画面绘制器”。
// Raindrops 负责算水滴在哪里，RainRenderer 负责把这些水滴真正画到屏幕上。
class RainRenderer {
  private canvas: HTMLCanvasElement
  private gl: GL | null = null
  private canvasLiquid: HTMLCanvasElement
  private width: number = 0
  private height: number = 0
  private imageShine: HTMLImageElement | HTMLCanvasElement | null
  private imageFg: HTMLImageElement | HTMLCanvasElement
  private imageBg: HTMLImageElement | HTMLCanvasElement
  private textures: TextureItem[] | null = null
  private programWater: WebGLProgram | null = null
  private programBlurX: WebGLProgram | null = null
  private programBlurY: WebGLProgram | null = null
  public parallaxX: number = 0
  public parallaxY: number = 0
  private renderShadow: boolean = false
  private options: Required<RainRendererOptions>
  private _animationFrameId: number | null = null

  constructor(
    canvas: HTMLCanvasElement,
    canvasLiquid: HTMLCanvasElement,
    imageFg: HTMLImageElement | HTMLCanvasElement,
    imageBg: HTMLImageElement | HTMLCanvasElement,
    imageShine: HTMLImageElement | HTMLCanvasElement | null = null,
    options: RainRendererOptions = {}
  ) {
    this.canvas = canvas
    this.canvasLiquid = canvasLiquid
    this.imageShine = imageShine
    this.imageFg = imageFg
    this.imageBg = imageBg
    this.options = Object.assign({}, defaultOptions, options)
    this.init()
  }

  // 初始化 WebGL：准备画布大小、shader、图片纹理等。
  private init(): void {
    this.width = this.canvas.width
    this.height = this.canvas.height
    this.gl = new GL(this.canvas, { alpha: false }, vertShader, fragShader)
    const gl = this.gl
    this.programWater = gl.program

    // uniform 是传给 shader 的参数。
    // 比如画布大小、亮度、折射强度，shader 都要靠这些参数计算画面。
    gl.createUniform("2f", "resolution", this.width, this.height)
    gl.createUniform("1f", "textureRatio", this.imageBg.width / this.imageBg.height)
    gl.createUniform("1i", "renderShine", this.imageShine == null ? false : true)
    gl.createUniform("1i", "renderShadow", this.options.renderShadow)
    gl.createUniform("1f", "minRefraction", this.options.minRefraction)
    gl.createUniform(
      "1f",
      "refractionDelta",
      this.options.maxRefraction - this.options.minRefraction
    )
    gl.createUniform("1f", "brightness", this.options.brightness)
    gl.createUniform("1f", "alphaMultiply", this.options.alphaMultiply)
    gl.createUniform("1f", "alphaSubtract", this.options.alphaSubtract)
    gl.createUniform("1f", "parallaxBg", this.options.parallaxBg)
    gl.createUniform("1f", "parallaxFg", this.options.parallaxFg)

    gl.createTexture(null, 0)

    // 这里准备几张要交给 WebGL 的图片：
    // 水滴高光、前景图、背景图。
    this.textures = [
      { name: "textureShine", img: this.imageShine == null ? createCanvas(2, 2) : this.imageShine },
      { name: "textureFg", img: this.imageFg },
      { name: "textureBg", img: this.imageBg },
    ]

    this.textures.forEach((texture: TextureItem, i: number) => {
      gl.createTexture(texture.img, i + 1)
      gl.createUniform("1i", texture.name, i + 1)
    })

    // 准备好后开始一帧一帧地画。
    this.draw()
  }

  // 停止绘制，并把 WebGL 相关资源清掉。
  public abort(): void {
    if (this._animationFrameId) {
      cancelAnimationFrame(this._animationFrameId)
      this._animationFrameId = null
    }
    if (this.gl) {
      if (this.textures) {
        this.textures.forEach((texture: TextureItem, i: number) => {
          if (this.gl && this.gl.deleteTexture) {
            this.gl.deleteTexture(i + 1)
          }
        })
      }
      if (this.gl.deleteProgram) {
        this.gl.deleteProgram()
      }
      this.gl = null
    }
    if (this.canvas && this.canvas.getContext) {
      const ctx = this.canvas.getContext("2d")
      ctx && ctx.clearRect(0, 0, this.canvas.width, this.canvas.height)
    }
    if (this.canvasLiquid && this.canvasLiquid.getContext) {
      const ctx = this.canvasLiquid.getContext("2d")
      ctx && ctx.clearRect(0, 0, this.canvasLiquid.width, this.canvasLiquid.height)
    }
    this.canvas = null as any
    this.canvasLiquid = null as any
    this.imageShine = null
    this.imageFg = null as any
    this.imageBg = null as any
    this.textures = null
    this.programWater = null
    this.programBlurX = null
    this.programBlurY = null
  }

  // 这是最终画面动画循环。
  // 它会不断执行：更新水滴纹理 -> 让 WebGL 画一次 -> 等下一帧再来。
  private draw(): void {
    if (!this.gl || !this.programWater) return

    this.gl.useProgram(this.programWater)
    // 把鼠标造成的轻微偏移传给 shader，让画面有一点视差。
    this.gl.createUniform("2f", "parallax", this.parallaxX, this.parallaxY)
    this.updateTexture()
    this.gl.draw()

    // requestAnimationFrame 会在浏览器下一次准备刷新画面时再调用 draw。
    // 所以只要不 abort，它就会一直画下去，看起来就是动画。
    this._animationFrameId = requestAnimationFrame(this.draw.bind(this))
  }

  // 更新静态图片纹理，比如背景图、前景图。
  public updateTextures(): void {
    if (!this.gl || !this.textures) return

    this.textures.forEach((texture: TextureItem, i: number) => {
      this.gl!.activeTexture(i + 1)
      this.gl!.updateTexture(texture.img)
    })
  }

  // 更新水滴纹理。
  // canvasLiquid 是 Raindrops 画好的水滴画布，每一帧都可能变化。
  private updateTexture(): void {
    if (!this.gl) return

    this.gl.activeTexture(0)
    this.gl.updateTexture(this.canvasLiquid)
  }

  public resize(): void {
  }

  public get overlayTexture(): any {
    return null
  }

  public set overlayTexture(v: any) {
  }
}

export default RainRenderer
