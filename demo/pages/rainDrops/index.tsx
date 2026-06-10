import React, { useRef, useState } from 'react'
import './index.css'

// 这个页面是用来“拆开看水滴怎么做出来的”。
// 可以把它想成做手工：先准备水滴形状，再涂颜色，最后把它们贴在一起。
const ImageToCanvas: React.FC = () => {
  // 临时画布：先把水滴的颜色画在这里。
  const dropBuffer = useRef<HTMLCanvasElement>(null)
  // 主画布：先放水滴的形状，再把颜色套进去。
  const drop = useRef<HTMLCanvasElement>(null)
  // 清理用的画布：用来画一个圆，看看“擦掉水滴”的范围长什么样。
  const clearDropletsGfx = useRef<HTMLCanvasElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  // 一打开页面，默认就用项目自带的水滴颜色图。
  const [selectedImage, setSelectedImage] = useState<string | null>('img/drop-color.png')

  const handleColorRender = () => {
    const ctx = dropBuffer.current!.getContext('2d')
    // screen 会让颜色更亮，就像给水滴加了一点反光。
    ctx!.globalCompositeOperation = 'screen'
    ctx!.fillStyle = 'rgba(0,0,' + 255 + ',1)'
    ctx!.fillRect(0, 0, dropBuffer.current!.width, dropBuffer.current!.height)
  }

  const handleRenderdropAlpha = () => {
    const ctx = drop.current!.getContext('2d')
    const img = new Image()
    img.onload = () => {
      // 图片加载完后，才知道它有多大，所以这时再设置画布大小。
      drop.current!.width = img.width
      drop.current!.height = img.height
      ctx!.globalCompositeOperation = 'source-over'
      ctx!.drawImage(img, 0, 0, drop.current!.width, drop.current!.height)
    }
    img.src = 'img/drop-alpha.png'
  }
  const handleRender = () => {
    if (!selectedImage) {
      alert('请先上传图片')
      return
    }

    const canvas = dropBuffer.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    // source-over 就是普通画法：后画的东西盖在前面的东西上。
    ctx!.globalCompositeOperation = 'source-over'
    if (!ctx) return

    const img = new Image()
    img.onload = () => {
      canvas.width = img.width
      canvas.height = img.height
      ctx.drawImage(img, 0, 0)
    }
    img.src = selectedImage
  }

  const mergeCanvas = () => {
    const ctx = drop.current!.getContext('2d')
    // source-in 像剪刀：只留下“形状”和“颜色”重合的地方。
    ctx!.globalCompositeOperation = 'source-in'
    ctx!.drawImage(dropBuffer.current!, 0, 0, drop.current?.width!, drop.current?.height!)
  }
  const handleClearDropletsGfx = () => { 
    let clearDropletsCtx = clearDropletsGfx.current!.getContext('2d')
    if (clearDropletsCtx) {
      // 画一个黑色圆圈，表示要被清理掉的水滴范围。
      clearDropletsCtx.fillStyle = '#000'
      clearDropletsCtx.beginPath()
      clearDropletsCtx.arc(64, 64, 64, 0, Math.PI * 2)
      clearDropletsCtx.fill()
    }
  }
  return (
    <div className='container'>
      <h1>renderDropsGfx模拟</h1>
      <div className='button-group'>
        {/* 按钮从左到右点一遍，就能看到水滴一步步是怎么做出来的。 */}
        <button onClick={handleRenderdropAlpha}>渲染dropAlpha</button>
        <button onClick={handleRender}>渲染dropColor</button>
        <button onClick={handleColorRender}>scree蒙版</button>
        <button onClick={mergeCanvas}>合成</button>
        <button onClick={handleClearDropletsGfx}>clearDropletsGfx</button>
      </div>

      <div className='canvas-wrapper'>
        <canvas ref={dropBuffer} />
        <canvas ref={drop} />
        <canvas ref={clearDropletsGfx} />
      </div>
    </div>
  )
}

export default ImageToCanvas
