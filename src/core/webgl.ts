// 从 canvas 上拿到 WebGL 画笔。
// 如果拿不到，说明当前浏览器或设备不支持 WebGL。
export function getContext(
  canvas: HTMLCanvasElement,
  options: WebGLContextAttributes = {}
): WebGLRenderingContext | null {
  let contexts = ["webgl", "experimental-webgl"]
  let context: WebGLRenderingContext | null = null

  contexts.some((name) => {
    try {
      context = canvas.getContext(name, options) as WebGLRenderingContext
    } catch (e) {}
    return context != null
  })

  if (context == null) {
    document.body.classList.add("no-webgl")
  }

  return context
}

// 创建一套 WebGL 绘制程序。
// 它会把“顶点 shader”和“像素 shader”合在一起，之后显卡就按这套规则画图。
export function createProgram(
  gl: WebGLRenderingContext,
  vertexScript: string,
  fragScript: string
): WebGLProgram | null {
  let vertexShader = createShader(gl, vertexScript, gl.VERTEX_SHADER)
  let fragShader = createShader(gl, fragScript, gl.FRAGMENT_SHADER)

  if (!vertexShader || !fragShader) {
    return null
  }

  let program = gl.createProgram()
  if (!program) {
    return null
  }

  // 把两段 shader 装进同一个程序里。
  gl.attachShader(program, vertexShader)
  gl.attachShader(program, fragShader)

  gl.linkProgram(program)

  let linked = gl.getProgramParameter(program, gl.LINK_STATUS)
  if (!linked) {
    var lastError = gl.getProgramInfoLog(program)
    error("Error in program linking: " + lastError)
    gl.deleteProgram(program)
    return null
  }

  // 准备两个位置：一个表示矩形顶点，一个表示图片坐标。
  var positionLocation = gl.getAttribLocation(program, "a_position")
  var texCoordLocation = gl.getAttribLocation(program, "a_texCoord")

  var texCoordBuffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, texCoordBuffer)
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1.0, -1.0, 1.0, -1.0, -1.0, 1.0, -1.0, 1.0, 1.0, -1.0, 1.0, 1.0]),
    gl.STATIC_DRAW
  )
  gl.enableVertexAttribArray(texCoordLocation)
  gl.vertexAttribPointer(texCoordLocation, 2, gl.FLOAT, false, 0, 0)

  // 创建一个缓冲区，用来放矩形四个角的位置。
  var buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.enableVertexAttribArray(positionLocation)
  gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0)

  return program
}

// 创建一段 shader。
// shader 可以理解成写给显卡看的“小程序”。
export function createShader(
  gl: WebGLRenderingContext,
  script: string,
  type: number
): WebGLShader | null {
  let shader = gl.createShader(type)
  if (!shader) {
    return null
  }

  gl.shaderSource(shader, script)
  gl.compileShader(shader)

  let compiled = gl.getShaderParameter(shader, gl.COMPILE_STATUS)

  if (!compiled) {
    let lastError = gl.getShaderInfoLog(shader)
    error("Error compiling shader '" + shader + "':" + lastError)
    gl.deleteShader(shader)
    return null
  }
  return shader
}

// 创建纹理。
// 纹理可以理解成 WebGL 世界里的图片。
export function createTexture(
  gl: WebGLRenderingContext,
  source: TexImageSource | null,
  i: number
): WebGLTexture | null {
  var texture = gl.createTexture()
  if (!texture) {
    return null
  }

  activeTexture(gl, i)
  gl.bindTexture(gl.TEXTURE_2D, texture)

  // 这些设置表示：图片边缘不要重复，缩放时尽量平滑。
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)

  if (source == null) {
    return texture
  } else {
    updateTexture(gl, source)
  }

  return texture
}

// 给 shader 里的变量传值。
// name 会自动加上 u_，比如 name 是 resolution，就会找 u_resolution。
export function createUniform(
  gl: WebGLRenderingContext,
  program: WebGLProgram,
  type: string,
  name: string,
  ...args: any[]
): void {
  let location = gl.getUniformLocation(program, "u_" + name)
  ;(gl as any)["uniform" + type](location, ...args)
}

// 选择第几张纹理。
export function activeTexture(gl: WebGLRenderingContext, i: number): void {
  ;(gl as any).activeTexture((gl as any)["TEXTURE" + i])
}

// 把一张图片或 canvas 的内容放进当前纹理。
export function updateTexture(gl: WebGLRenderingContext, source: TexImageSource): void {
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
}

// 设置一个矩形的位置。
// 这个项目里用它画一个铺满画布的大矩形，再让 shader 给矩形上色。
export function setRectangle(
  gl: WebGLRenderingContext,
  x: number,
  y: number,
  width: number,
  height: number
): void {
  var x1 = x
  var x2 = x + width
  var y1 = y
  var y2 = y + height
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([x1, y1, x2, y1, x1, y2, x1, y2, x2, y1, x2, y2]),
    gl.STATIC_DRAW
  )
}

// WebGL 出错时统一打印出来，方便排查。
function error(msg: string): void {
  console.error(msg)
}
