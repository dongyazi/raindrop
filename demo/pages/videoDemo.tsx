import React from 'react'
import Rain from './demo'

// 视频雨景示例页。
// 这里给 Rain 传 useVideo，它就会读取页面里的 test.mp4 来做动态雨景。
export default function VideoDemo() {
  return <Rain useVideo autoStart title='视频雨景示例'>视频雨景示例</Rain>
}
