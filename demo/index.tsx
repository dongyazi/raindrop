import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './APP'

// 这是整个页面开始运行的地方。
// 先放一个叫 app 的空盒子，React 后面会把页面内容都放进这个盒子里。
document.body.innerHTML = "<div id='app'></div>"
const root = createRoot(document.querySelector('#app') as Element)

// 把 App 这个“大组件”放到页面上，用户看到的内容就从这里开始。
root.render(<App></App>)
