import CommonRain, { BaseRainOptions, CommonLoadTexturesOptions } from './common-rain'
import VideoRain, { VideoLoadTexturesOptions, VideoRainOptions } from './video-rain'

// RainOptions 是创建雨景时可以传进来的配置。
// 可以把它理解成“告诉下雨机器要用哪些图片、视频和参数”。
export interface RainOptions extends CommonLoadTexturesOptions,VideoLoadTexturesOptions {
}

// Rain 是给外面使用的总入口。
// 外部页面不用关心内部有多少类，只要 new Rain(...) 再 init() 就能开始下雨。
export default class Rain {
  private _id: string
  private _options: VideoLoadTexturesOptions | CommonLoadTexturesOptions
  private instance: CommonRain | VideoRain
  constructor(id: string, options: RainOptions) {
    this._id = id
    this._options = options
    if (options.video) {
      // 如果传了 video，就走视频雨景模式。
      this.instance = new VideoRain()
    } else {
      // 没传 video，就走普通图片雨景模式。
      this.instance = new CommonRain()
    }
  }

  // 开始加载图片/视频素材，素材准备好后就会开始画雨。
  init() {
    this.instance.loadTextures(this._id, this._options)
  }
  // 暂停雨：这里目前还没写具体逻辑。
  pause() {}
  // 恢复雨：这里目前还没写具体逻辑。
  resume() {}

  // 停止下雨，并清理画布和动画。
  abort() {
    this.instance.abort()
  }
}
