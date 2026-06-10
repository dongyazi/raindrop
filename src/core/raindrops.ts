import times from './times.js'
import createCanvas from './create-canvas.js'
import { random, chance } from './random.js'

let dropSize = 64

// 一滴大水滴的数据。
// x/y 是位置，r 是半径，momentum 可以理解成“往下滑的力气”。
interface Drop {
  x: number
  y: number
  r: number
  spreadX: number
  spreadY: number
  momentum: number
  momentumX: number
  lastSpawn: number
  nextSpawn: number
  parent: Drop | null
  isNew: boolean
  killed: boolean
  shrink: number
}

interface RaindropsOptions {
  minR?: number
  maxR?: number
  maxDrops?: number
  rainChance?: number
  rainLimit?: number
  dropletsRate?: number
  dropletsSize?: [number, number]
  dropletsCleaningRadiusMultiplier?: number
  raining?: boolean
  globalTimeScale?: number
  trailRate?: number
  autoShrink?: boolean
  spawnArea?: [number, number]
  trailScaleRange?: [number, number]
  collisionRadius?: number
  collisionRadiusIncrease?: number
  dropFallMultiplier?: number
  collisionBoostMultiplier?: number
  collisionBoost?: number
}

/**
 * 水滴动画的默认设置。
 * 这些值决定：水滴有多大、多久生成一滴、下落快不快、会不会拖尾。
 *
 * minR / maxR: 水滴最小和最大有多大。
 * maxDrops: 画面里最多同时有多少滴大水滴。
 * rainChance / rainLimit: 每一帧有多大概率生成新水滴，以及最多生成几滴。
 * dropletsRate / dropletsSize: 小水珠生成的速度和大小。
 * globalTimeScale: 整体动画速度，越大越快。
 * trailRate: 大水滴滑动时留下小尾巴的频率。
 */
export const raindropsDefaultOptions: Required<RaindropsOptions> = {
  minR: 10, // 最小水滴半径
  maxR: 40, // 最大水滴半径
  maxDrops: 900, // 最大水滴数量
  rainChance: 0.3, // 每帧生成雨滴的概率
  rainLimit: 3, // 每帧最大生成雨滴数量
  dropletsRate: 50, // 小水滴生成速率
  dropletsSize: [2, 4], // 小水滴半径范围
  dropletsCleaningRadiusMultiplier: 0.43, // 清除小水滴时的半径缩放
  raining: true, // 是否下雨
  globalTimeScale: 1, // 全局时间缩放
  trailRate: 1, // 拖尾生成速率
  autoShrink: true, // 是否自动收缩
  spawnArea: [-0.1, 0.95], // 雨滴生成区域
  trailScaleRange: [0.2, 0.5], // 拖尾水滴缩放范围
  collisionRadius: 0.65, // 碰撞检测半径系数
  collisionRadiusIncrease: 0.01, // 碰撞检测半径增量
  dropFallMultiplier: 1, // 下落速度系数
  collisionBoostMultiplier: 0.05, // 碰撞动量提升系数
  collisionBoost: 1 // 碰撞基础动量提升
}

// Raindrops 专门负责“水滴自己怎么动”。
// 它不负责最终的 WebGL 折射效果，只负责把水滴形状画到一张隐藏 canvas 上。
export default class Raindrops {
  private dropColor: HTMLImageElement | HTMLCanvasElement
  private dropAlpha: HTMLImageElement | HTMLCanvasElement
  public canvas: HTMLCanvasElement | null = null
  private ctx: CanvasRenderingContext2D | null = null
  public width: number = 0
  public height: number = 0
  public scale: number = 0
  private dropletsPixelDensity: number = 1
  // droplets 是小水珠专用画布。
  private droplets: HTMLCanvasElement | null = null
  private dropletsCtx: CanvasRenderingContext2D | null = null
  private dropletsCounter: number = 0 // 画布上水滴的数量
  // drops 记录所有正在运动的大水滴。
  private drops: Drop[] = []
  // dropsGfx 预先存好不同亮度的水滴小图片，真正画水滴时直接拿来用。
  private dropsGfx: HTMLCanvasElement[] = []
  private clearDropletsGfx: HTMLCanvasElement | null = null
  private textureCleaningIterations: number = 0 // 清除小水滴的迭代次数
  private lastRender: number | null = null
  private animationId: number | null = null
  private isRunning: boolean = false
  public options: Required<RaindropsOptions>

  constructor(
    width: number,
    height: number,
    scale: number,
    dropAlpha: HTMLImageElement | HTMLCanvasElement,
    dropColor: HTMLImageElement | HTMLCanvasElement,
    options: RaindropsOptions = {}
  ) {
    this.width = width
    this.height = height
    this.scale = scale
    this.dropAlpha = dropAlpha
    this.dropColor = dropColor
    this.options = Object.assign({}, raindropsDefaultOptions, options)
    this.init()
  }

  // 初始化水滴系统：创建隐藏画布、准备水滴图片，然后启动动画。
  private init(): void {
    this.canvas = createCanvas(this.width, this.height)
    this.ctx = this.canvas.getContext('2d')
    this.droplets = createCanvas(
      this.width * this.dropletsPixelDensity,
      this.height * this.dropletsPixelDensity
    )
    this.dropletsCtx = this.droplets.getContext('2d')
    this.drops = []
    this.dropsGfx = []
    this.renderDropsGfx()
    this.startAnimation()
  }

  get deltaR(): number {
    return this.options.maxR - this.options.minR
  }

  get area(): number {
    return (this.width * this.height) / this.scale
  }

  get areaMultiplier(): number {
    return Math.sqrt(this.area / (1024 * 768))
  }

  private drawDroplet(x: number, y: number, r: number): void {
    this.drawDrop(this.dropletsCtx!, {
      x: x * this.dropletsPixelDensity,
      y: y * this.dropletsPixelDensity,
      r: r * this.dropletsPixelDensity,
      spreadX: 0,
      spreadY: 0,
      momentum: 0,
      momentumX: 0,
      lastSpawn: 0,
      nextSpawn: 0,
      parent: null,
      isNew: true,
      killed: false,
      shrink: 0
    })
  }

  //重新加载
  public reload(): void {
    console.log('开始重新加载Canvas...')

    // 1. 停止当前动画循环
    this.pauseAnimation()

    // 2. 完全清除主Canvas
    //this.ctx.clearRect(0, 0, this.width, this.height);

    // // 3. 完全清除小水滴Canvas
    // this.dropletsCtx.clearRect(0, 0,
    //   this.width * this.dropletsPixelDensity,
    //   this.height * this.dropletsPixelDensity
    // );

    // // 4. 重置所有状态变量
    // this.drops = [];
    // this.dropsGfx = [];
    // this.clearDropletsGfx = null;
    // this.dropletsCounter = 0;
    // this.textureCleaningIterations = 0;
    // this.lastRender = null;

    // // 5. 重新创建Canvas (可选，确保完全清洁)
    // this.canvas = createCanvas(this.width, this.height);
    // this.ctx = this.canvas.getContext('2d');

    // this.droplets = createCanvas(
    //   this.width * this.dropletsPixelDensity,
    //   this.height * this.dropletsPixelDensity
    // );
    // this.dropletsCtx = this.droplets.getContext('2d');

    // // 6. 重新渲染图形资源
    // this.renderDropsGfx();

    // // 7. 重新启动动画
    // this.isRunning = true;
    // this.update();

    // console.log('Canvas重新加载完成！');
  }

  // 启动动画。
  // 这里会先调用一次 update，update 里面又会安排下一帧继续调用自己。
  public startAnimation(): void {
    if (!this.isRunning) {
      this.isRunning = true
      this.lastRender = null // 重置时间
      this.update()
    }
  }

  // 终止动画，并把画布和数据清空。
  public abort(): void {
    // 1. 停止动画循环
    this.pauseAnimation()

    // 2. 清空主画布内容
    if (this.ctx && this.canvas) {
      this.ctx.clearRect(0, 0, this.width, this.height)
    }
    // 3. 清空小水滴画布内容
    if (this.dropletsCtx && this.droplets) {
      this.dropletsCtx.clearRect(
        0,
        0,
        this.width * this.dropletsPixelDensity,
        this.height * this.dropletsPixelDensity
      )
    }
    // 4. 清空所有数据结构
    if (this.drops) this.drops.length = 0
    if (this.dropsGfx) this.dropsGfx.length = 0
    if (this.clearDropletsGfx) this.clearDropletsGfx = null
    this.dropletsCounter = 0
    this.textureCleaningIterations = 0
    this.lastRender = null

    // 5. 释放 canvas 和上下文引用，方便浏览器回收内存。
    this.ctx = null
    this.canvas = null
    this.dropletsCtx = null
    this.droplets = null
  }

  // 预先生成很多张水滴小图片。
  // 后面画水滴时不用每次重新合成，直接按大小/亮度拿一张来画，速度会更快。
  private renderDropsGfx(): void {
    let dropBuffer = createCanvas(dropSize, dropSize)
    let dropBufferCtx = dropBuffer.getContext('2d')
    if (!dropBufferCtx) return
    this.dropsGfx = Array.apply(null, Array(255)).map((cur, i) => {
      let drop = createCanvas(dropSize, dropSize)
      let dropCtx = drop.getContext('2d')
      if (!dropCtx) return drop
      dropBufferCtx.clearRect(0, 0, dropSize, dropSize)
      // 先画水滴颜色。
      dropBufferCtx.globalCompositeOperation = 'source-over'
      dropBufferCtx.drawImage(this.dropColor, 0, 0, dropSize, dropSize)
      // 再叠一点亮度，让水滴有高光。
      dropBufferCtx.globalCompositeOperation = 'screen'
      dropBufferCtx.fillStyle = 'rgba(0,0,' + i + ',1)'
      dropBufferCtx.fillRect(0, 0, dropSize, dropSize)
      // 先画水滴形状。
      dropCtx.globalCompositeOperation = 'source-over'
      dropCtx.drawImage(this.dropAlpha, 0, 0, dropSize, dropSize)
      // 再把颜色裁进水滴形状里，得到一张完整水滴图。
      dropCtx.globalCompositeOperation = 'source-in'
      dropCtx.drawImage(dropBuffer, 0, 0, dropSize, dropSize)
      return drop
    })
    // 这个圆形图后面用来“擦掉”小水珠。
    this.clearDropletsGfx = createCanvas(128, 128)
    let clearDropletsCtx = this.clearDropletsGfx.getContext('2d')
    if (clearDropletsCtx) {
      clearDropletsCtx.fillStyle = '#000'
      clearDropletsCtx.beginPath()
      clearDropletsCtx.arc(64, 64, 64, 0, Math.PI * 2)
      clearDropletsCtx.fill()
    }
  }

  // 把一滴水画到指定 canvas 上。
  private drawDrop(ctx: CanvasRenderingContext2D, drop: Drop): void {
    if (this.dropsGfx.length > 0) {
      let x = drop.x
      let y = drop.y
      let r = drop.r
      let spreadX = drop.spreadX
      let spreadY = drop.spreadY

      // 水滴往下滑时会被拉长一点，看起来更像真的雨滴。
      let scaleX = 1
      let scaleY = 1.5

      let d = Math.max(0, Math.min(1, ((r - this.options.minR) / this.deltaR) * 0.9))
      d *= 1 / ((drop.spreadX + drop.spreadY) * 0.5 + 1)

      ctx.globalAlpha = 1
      ctx.globalCompositeOperation = 'source-over'

      d = Math.floor(d * (this.dropsGfx.length - 1))
      ctx.drawImage(
        this.dropsGfx[d],
        (x - r * scaleX * (spreadX + 1)) * this.scale,
        (y - r * scaleY * (spreadY + 1)) * this.scale,
        r * 2 * scaleX * (spreadX + 1) * this.scale,
        r * 2 * scaleY * (spreadY + 1) * this.scale
      )
    }
  }

  // 清除小水滴。
  // 大水滴滑过的地方，小水珠会被擦掉一些。
  private clearDroplets(x: number, y: number, r: number = 30): void {
    if (!this.dropletsCtx || !this.clearDropletsGfx) return

    let ctx = this.dropletsCtx
    ctx.globalCompositeOperation = 'destination-out'

    // destination-out 像橡皮擦：画到哪里，哪里就变透明。
    ctx.drawImage(
      this.clearDropletsGfx,
      (x - r) * this.dropletsPixelDensity * this.scale,
      (y - r) * this.dropletsPixelDensity * this.scale,
      r * 2 * this.dropletsPixelDensity * this.scale,
      r * 2 * this.dropletsPixelDensity * this.scale * 1.5
    )
  }

  // 清空主画布。每一帧重新画之前，都先擦干净旧画面。
  private clearCanvas(): void {
    if (this.ctx) {
      this.ctx.clearRect(0, 0, this.width, this.height)
    }
  }

  // 创建一滴水的数据。
  // 这里只是准备数据，还没有真正画到画布上。
  private createDrop(options: Partial<Drop>): Drop | null {
    if (this.drops.length >= this.options.maxDrops * this.areaMultiplier) return null

    return {
      x: 0,
      y: 0,
      r: 0,
      spreadX: 0,
      spreadY: 0,
      momentum: 0,
      momentumX: 0,
      lastSpawn: 0,
      nextSpawn: 0,
      parent: null,
      isNew: true,
      killed: false,
      shrink: 0,
      ...options
    }
  }

  public addDrop(drop: Drop): boolean {
    if (this.drops.length >= this.options.maxDrops * this.areaMultiplier || drop == null)
      return false

    this.drops.push(drop)
    return true
  }

  // 根据概率生成新的大水滴。
  // 不是每一帧都固定生成，而是像真实下雨一样，有一点随机性。
  private updateRain(timeScale: number): Drop[] {
    let rainDrops: Drop[] = []
    if (this.options.raining) {
      let limit = this.options.rainLimit * timeScale * this.areaMultiplier
      let count = 0
      while (chance(this.options.rainChance * timeScale * this.areaMultiplier) && count < limit) {
        count++
        // 随机一个水滴大小。Math.pow(n, 3) 会让小水滴更常见，大水滴更少见。
        let r = random(this.options.minR, this.options.maxR, (n: number) => {
          return Math.pow(n, 3)
        })
        let rainDrop = this.createDrop({
          x: random(this.width / this.scale),
          y: random(
            (this.height / this.scale) * this.options.spawnArea[0],
            (this.height / this.scale) * this.options.spawnArea[1]
          ),
          r: r,
          momentum: 1 + (r - this.options.minR) * 0.1 + random(2),
          spreadX: 1.5,
          spreadY: 1.5
        })
        if (rainDrop != null) {
          rainDrops.push(rainDrop)
        }
      }
    }
    return rainDrops
  }

  // 让所有水滴慢慢变小，相当于把雨滴清掉。
  public clearDrops(): void {
    this.drops.forEach((drop: Drop) => {
      setTimeout(() => {
        drop.shrink = 0.1 + random(0.5)
      }, random(1200))
    })
    this.clearTexture()
  }

  // 开启一段“清理小水珠”的时间。
  private clearTexture(): void {
    this.textureCleaningIterations = 50
  }

  // 暂停动画：取消下一帧更新。
  public pauseAnimation(): void {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId)
      this.animationId = null
    }
    this.isRunning = false
  }
  // 更新小水珠。
  // 小水珠是背景上那些细小的水点，和大水滴分开处理。
  private updateDroplets(timeScale: number): void {
    if (!this.dropletsCtx) return

    if (this.textureCleaningIterations > 0) {
      this.textureCleaningIterations -= 1 * timeScale
      this.dropletsCtx.globalCompositeOperation = 'destination-out'
      this.dropletsCtx.fillStyle = 'rgba(0,0,0,' + 0.05 * timeScale + ')'
      this.dropletsCtx.fillRect(
        0,
        0,
        this.width * this.dropletsPixelDensity,
        this.height * this.dropletsPixelDensity
      )
    }
    // 如果正在下雨，就不断补充一些随机位置的小水珠。
    if (this.options.raining) {
      // 根据时间累积要生成的小水珠数量，保证电脑快慢不同时密度也差不多。
      this.dropletsCounter += this.options.dropletsRate * timeScale * this.areaMultiplier

      // 真正把小水珠画出来。
      times(this.dropletsCounter, (i: number) => {
        this.dropletsCounter--
        this.drawDroplet(
          random(this.width / this.scale), //随机x
          random(this.height / this.scale), //随机y
          random(this.options.dropletsSize[0], this.options.dropletsSize[1], (n: number) => {
            return n * n // 随机水滴的大小
          })
        )
      })
    }
    if (this.ctx && this.droplets) {
      this.ctx.drawImage(this.droplets, 0, 0, this.width, this.height)
    }
  }
  // 更新大水滴。
  // 这里会处理：新水滴、下落、拖尾、碰撞合并、画到 canvas 上。
  private updateDrops(timeScale: number): void {
    let newDrops: Drop[] = []
    this.updateDroplets(timeScale)
    let rainDrops = this.updateRain(timeScale)
    newDrops = newDrops.concat(rainDrops)
    //按照雨滴的纵坐标（y）和横坐标（x）排序，保证渲染顺序正确（视觉上更自然）。
    this.drops.sort((a: Drop, b: Drop) => {
      let va = a.y * (this.width / this.scale) + a.x
      let vb = b.y * (this.width / this.scale) + b.x
      return va > vb ? 1 : va == vb ? 0 : -1
    })

    this.drops.forEach((drop: Drop, i: number) => {
      if (!drop.killed) {
        // 模拟重力：有些水滴会开始往下滑。
        if (
          chance(
            (drop.r - this.options.minR * this.options.dropFallMultiplier) *
              (0.1 / this.deltaR) *
              timeScale
          )
        ) {
          drop.momentum += random((drop.r / this.options.maxR) * 4)
        }
        if (this.options.autoShrink && drop.r <= this.options.minR && chance(0.05 * timeScale)) {
          drop.shrink += 0.01
        }
        drop.r -= drop.shrink * timeScale
        if (drop.r <= 0) drop.killed = true
        if (this.options.raining) {
          // 大水滴滑动时，会在后面生成更小的拖尾水滴。
          drop.lastSpawn += drop.momentum * timeScale * this.options.trailRate
          if (drop.lastSpawn > drop.nextSpawn) {
            let trailDrop = this.createDrop({
              x: drop.x + random(-drop.r, drop.r) * 0.1,
              y: drop.y - drop.r * 0.01,
              r: drop.r * random(this.options.trailScaleRange[0], this.options.trailScaleRange[1]),
              spreadY: drop.momentum * 0.1,
              parent: drop
            })

            if (trailDrop != null) {
              newDrops.push(trailDrop)

              drop.r *= Math.pow(0.97, timeScale)
              drop.lastSpawn = 0
              drop.nextSpawn =
                random(this.options.minR, this.options.maxR) -
                drop.momentum * 2 * this.options.trailRate +
                (this.options.maxR - drop.r)
            }
          }
        }
        drop.spreadX *= Math.pow(0.4, timeScale)
        drop.spreadY *= Math.pow(0.7, timeScale)
        let moved = drop.momentum > 0
        if (moved && !drop.killed) {
          // 根据 momentum 改变位置。momentum 越大，水滴下滑越快。
          drop.y += drop.momentum * this.options.globalTimeScale
          drop.x += drop.momentumX * this.options.globalTimeScale
          if (drop.y > this.height / this.scale + drop.r) {
            drop.killed = true
          }
        }
        let checkCollision = (moved || drop.isNew) && !drop.killed
        drop.isNew = false
        if (checkCollision) {
          // 检查附近水滴是否碰到一起。
          // 如果大水滴碰到小水滴，就把小水滴“吃掉”，变成更大的水滴。
          this.drops.slice(i + 1, i + 70).forEach((drop2: Drop) => {
            if (
              drop != drop2 &&
              drop.r > drop2.r &&
              drop.parent != drop2 &&
              drop2.parent != drop &&
              !drop2.killed
            ) {
              let dx = drop2.x - drop.x
              let dy = drop2.y - drop.y
              var d = Math.sqrt(dx * dx + dy * dy)
              if (
                d <
                (drop.r + drop2.r) *
                  (this.options.collisionRadius +
                    drop.momentum * this.options.collisionRadiusIncrease * timeScale)
              ) {
                let pi = Math.PI
                let r1 = drop.r
                let r2 = drop2.r
                let a1 = pi * (r1 * r1)
                let a2 = pi * (r2 * r2)
                let targetR = Math.sqrt((a1 + a2 * 0.8) / pi)
                if (targetR > this.options.maxR) {
                  targetR = this.options.maxR
                }
                drop.r = targetR
                drop.momentumX += dx * 0.1
                drop.spreadX = 0
                drop.spreadY = 0
                drop2.killed = true
                drop.momentum = Math.max(
                  drop2.momentum,
                  Math.min(
                    40,
                    drop.momentum +
                      targetR * this.options.collisionBoostMultiplier +
                      this.options.collisionBoost
                  )
                )
              }
            }
          })
        }
        // 水滴滑一会儿会慢慢减速。
        drop.momentum -= Math.max(1, this.options.minR * 0.5 - drop.momentum) * 0.1 * timeScale
        if (drop.momentum < 0) drop.momentum = 0
        drop.momentumX *= Math.pow(0.7, timeScale)
        if (!drop.killed) {
          newDrops.push(drop)
          if (moved && this.options.dropletsRate > 0)
            this.clearDroplets(
              drop.x,
              drop.y,
              drop.r * this.options.dropletsCleaningRadiusMultiplier
            )
          if (this.ctx) {
            this.drawDrop(this.ctx, drop)
          }
        }
      }
    })

    this.drops = newDrops
  }

  // 这就是水滴动画的“心跳”。
  // 每跳一次，就清空旧画面、计算新位置、重新画水滴，然后约好下一次继续跳。
  private update(): void {
    this.clearCanvas()
    let now = Date.now()
    if (this.lastRender == null) this.lastRender = now
    let deltaT = now - this.lastRender
    // timeScale 用来抵消电脑快慢差异。
    // 电脑卡一点时，下一帧会按经过的时间稍微多移动一点。
    let timeScale = deltaT / ((1 / 60) * 1000)
    if (timeScale > 1.1) timeScale = 1.1
    timeScale *= this.options.globalTimeScale
    this.lastRender = now

    this.updateDrops(timeScale)
    // 浏览器下一次刷新画面时，再调用 update。
    // 这行存在，动画才会一帧一帧持续动起来。
    this.animationId = requestAnimationFrame(this.update.bind(this))
  }

  // 把水滴画布交给外面使用。
  // RainRenderer 会拿这张画布去做最终的 WebGL 雨滴效果。
  public getCanvas(): HTMLCanvasElement | null {
    return this.canvas
  }
}
