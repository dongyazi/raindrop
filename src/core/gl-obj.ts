import * as WebGL from "./webgl"

// GL 是对原生 WebGL 的一层简单包装。
// 可以把 WebGL 想成“让显卡帮我们画图”的工具，这个类负责把常用操作收起来。
export default class GL {
  public canvas: HTMLCanvasElement | null = null
  public gl: WebGLRenderingContext | null = null
  public program: WebGLProgram | null = null
  public width: number = 0
  public height: number = 0
  public textures: (WebGLTexture | null)[] = []

  constructor(
    canvas: HTMLCanvasElement,
    options: WebGLContextAttributes,
    vert: string,
    frag: string
  ) {
    this.init(canvas, options, vert, frag)
  }

  // 初始化 WebGL：拿到画笔、准备画图程序，再告诉显卡以后用这套程序画。
  private init(
    canvas: HTMLCanvasElement,
    options: WebGLContextAttributes,
    vert: string,
    frag: string
  ): void {
    this.canvas = canvas
    this.width = canvas.width
    this.height = canvas.height
    this.gl = WebGL.getContext(canvas, options)
    this.program = this.createProgram(vert, frag)
    if (this.program) {
      this.useProgram(this.program)
    }
  }

  // 创建显卡要用的绘制程序。
  // vert 和 frag 是两段 shader 代码，简单理解就是“怎么摆点”和“怎么上色”。
  private createProgram(vert: string, frag: string): WebGLProgram | null {
    if (!this.gl) return null
    let program = WebGL.createProgram(this.gl, vert, frag)
    return program
  }

  // 切换当前要使用的绘制程序。
  public useProgram(program: WebGLProgram): void {
    this.program = program
    if (this.gl) {
      this.gl.useProgram(program)
    }
  }

  // 创建一张 WebGL 纹理。
  // 纹理可以理解成要贴到画面上的图片。
  public createTexture(source: TexImageSource | null, i: number): WebGLTexture | null {
    if (!this.gl) return null
    const texture = WebGL.createTexture(this.gl, source, i)
    this.textures[i] = texture
    return texture
  }

  // 删除绘制程序，停止使用时释放资源。
  public deleteProgram(): void {
    if (this.program && this.gl) {
      this.gl.deleteProgram(this.program)
      this.program = null
    }
  }

  // 删除某一张纹理，停止使用时释放资源。
  public deleteTexture(i: number): void {
    if (this.textures && this.textures[i] && this.gl) {
      this.gl.deleteTexture(this.textures[i]!)
      this.textures[i] = null
    }
  }

  // 给 shader 传值。
  // 比如传画布大小、亮度、水滴偏移量等。
  public createUniform(type: string, name: string, ...v: any[]): void {
    if (this.gl && this.program) {
      WebGL.createUniform(this.gl, this.program, type, name, ...v)
    }
  }

  // 选择第几张纹理，后面的更新或绘制就会作用到它。
  public activeTexture(i: number): void {
    if (this.gl) {
      WebGL.activeTexture(this.gl, i)
    }
  }

  // 更新纹理内容。
  // 水滴每一帧都会变，所以这里会反复把新的水滴画布交给 WebGL。
  public updateTexture(source: TexImageSource): void {
    if (this.gl) {
      WebGL.updateTexture(this.gl, source)
    }
  }

  // 真正让 WebGL 画一次。
  // 这里画的是一个铺满屏幕的大矩形，shader 会在这个矩形上做雨滴效果。
  public draw(): void {
    if (this.gl) {
      WebGL.setRectangle(this.gl, -1, -1, 2, 2)
      this.gl.drawArrays(this.gl.TRIANGLES, 0, 6)
    }
  }
}
