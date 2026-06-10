import React, { Suspense } from 'react'
import routes from './routes'
import { ThemeProvider } from '@mui/system'
import { ConfigProvider } from 'antd'
import zhCN from 'antd/locale/zh_CN'
import { createBrowserRouter, createHashRouter, RouterProvider } from 'react-router-dom'

// 这里告诉 TypeScript：代码里会用到 process.env.NODE_ENV。
// 你可以把它理解成一个小开关，用来判断现在是“开发时”还是“发布后”。
declare const process: { env: { NODE_ENV?: string } }

// 路由就是“地址和页面的对应表”。
// 比如访问 /rainDrops，就显示雨滴调试页面。
const router = createBrowserRouter(
  routes,
  process.env.NODE_ENV == 'production' ? { basename: '/blog/markdown-editor/' } : undefined
)
//const router = createBrowserRouter(routes, { basename: "/blog/example/" })

export default () => (
  // 这里给 antd 组件设置中文，比如按钮、弹窗里的默认文字会按中文显示。
  <ConfigProvider locale={zhCN}>
    <RouterProvider router={router}></RouterProvider>
  </ConfigProvider>
)
