import { type RouteObject } from 'react-router-dom'
import Index from '@@/pages'
import RainDrops from '@@/pages/rainDrops'
import VideoDemo from '@@/pages/videoDemo'

// 这里像一张“菜单表”：
// 浏览器地址是什么，就打开对应的页面。
export default [
  {
    // 打开首页 / 时，显示首页组件。
    path: '/',
    index: true,
    Component: Index
  },
  // /rain 也打开同一个功能展示面板，避免留下空页面。
  { path: '/rain', Component: Index },
  // 打开 /rainDrops 时，显示雨滴图片合成的调试页面。
  { path: '/rainDrops', Component: RainDrops },
  // 打开 /videoRain 时，显示视频雨景示例页面。
  { path: '/videoRain', Component: VideoDemo }
] as RouteObject[]
