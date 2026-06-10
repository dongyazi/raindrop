import React, { PropsWithChildren, useEffect, useRef } from 'react'
import Rain from '../../src/core'
import { Button } from 'antd'
export interface RainProps extends PropsWithChildren {
  style?: React.CSSProperties
  useVideo?: boolean
  bg?: string
  fg?: string
  minR?: number
  maxR?: number
  maxDrops?: number
  raining?: boolean
  rainChance?: number
  rainLimit?: number
  dropletsRate?: number
  trailRate?: number
  flash?: boolean
  autoStart?: boolean
  title?: string
}

// 这个组件专门用来展示“下雨效果”。
// 页面上的两个按钮可以开始下雨，也可以停止下雨。
export default (props: RainProps) => {
  const {
    style,
    children,
    useVideo,
    bg = 'img/weather/texture-rain-bg.png',
    fg = 'img/weather/texture-rain-fg.png',
    minR = 30,
    maxR = 60,
    maxDrops,
    raining = true,
    rainChance,
    rainLimit,
    dropletsRate,
    trailRate,
    flash = false,
    autoStart = false,
    title
  } = props

  // Rain 可以理解成“下雨机器”。
  // 用 useRef 存起来，是为了让这个机器只创建一次，不要每次刷新页面内容都重新造一台。
  const rainstance = useRef<Rain>(
    new Rain('#aling-rain-cover', {
      // 背景图和前景图像两张透明贴纸，叠起来后画面会更像真的雨天。
      bg,
      fg,
      onAbort() {
        console.log('abort')
      },
      minR,
      maxR,
      maxDrops,
      raining,
      rainChance,
      rainLimit,
      dropletsRate,
      trailRate,
      // dropAlpha 决定水滴的形状，dropColor 决定水滴的颜色和亮光。
      dropAlpha: 'img/drop-alpha.png',
      dropColor: 'img/drop-color.png',
      // 传了 video 才会走 VideoRain；不传就是普通图片雨景。
      ...(useVideo ? { video: '#video-el' } : {}),
      onInit() {
        console.log('init')
      }
    })
  )

  useEffect(() => {
    if (autoStart) {
      rainstance.current.init()
    }

    return () => {
      rainstance.current.abort()
    }
  }, [autoStart])

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        minHeight: 520,
        height: '100%',
        overflow: 'hidden',
        background: '#101820',
        ...style
      }}
    >
      <div
        style={{
          // 这个大盒子铺满页面，雨滴会画在里面的 canvas 上。
          width: '100%',
          position: 'absolute',
          inset: 0,
          overflow: 'hidden',
          zIndex: 1,
          height: '100%'
        }}
      >
        <div
          style={{
            position: 'absolute',
            zIndex: 3,
            left: 16,
            top: 16,
            display: 'flex',
            gap: 8,
            alignItems: 'center',
            flexWrap: 'wrap'
          }}
        >
          {title && (
            <span
              style={{
                color: '#fff',
                fontSize: 14,
                background: 'rgba(0,0,0,.45)',
                border: '1px solid rgba(255,255,255,.2)',
                borderRadius: 6,
                padding: '6px 10px'
              }}
            >
              {title}
            </span>
          )}
        <Button onClick={() => rainstance.current.init()}>
          {useVideo ? '启动视频雨景' : '启动图片雨景'}
        </Button>
        <Button onClick={() => rainstance.current.abort()}>终止渲染</Button>
        </div>
        <canvas
          style={{ width: '100%', height: '100%' }}
          id='aling-rain-cover'
          //ref={canvasRef}
        ></canvas>
        {flash && <div className='rain-lightning-flash' />}
        {useVideo && (
          <video
            // 这个 video 给 VideoRain 当素材，雨景会不断读取它当前播放的画面。
            style={{
              position: 'absolute',
              right: 16,
              bottom: 16,
              zIndex: 2,
              width: 360,
              height: 202,
              objectFit: 'cover',
              borderRadius: 8,
              border: '1px solid rgba(255,255,255,.35)',
              boxShadow: '0 12px 30px rgba(0,0,0,.35)'
            }}
            autoPlay
            loop
            muted
            playsInline
            width={360}
            height={202}
            id='video-el'
            src='test.mp4'
          ></video>
        )}
      </div>
      <div style={{ position: 'relative', zIndex: 2 }}>{children}</div>
    </div>
  )
}
