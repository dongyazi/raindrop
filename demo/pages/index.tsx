import React, { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Rain from '@@/pages/demo'
import './index.css'

type Mode = 'image' | 'video'
type Strength = 'light' | 'normal' | 'heavy'

const weatherPresets = [
  {
    id: 'rain',
    name: '雨天',
    bg: 'img/weather/texture-rain-bg.png',
    fg: 'img/weather/texture-rain-fg.png',
    raining: true,
    flash: false
  },
  {
    id: 'drizzle',
    name: '小雨',
    bg: 'img/weather/texture-drizzle-bg.png',
    fg: 'img/weather/texture-drizzle-fg.png',
    raining: true,
    flash: false
  },
  {
    id: 'storm',
    name: '暴雨',
    bg: 'img/weather/texture-storm-lightning-bg.png',
    fg: 'img/weather/texture-storm-lightning-fg.png',
    raining: true,
    flash: true
  },
  {
    id: 'sun',
    name: '晴天贴图',
    bg: 'img/weather/texture-sun-bg.png',
    fg: 'img/weather/texture-sun-fg.png',
    raining: false,
    flash: false
  },
  {
    id: 'fallout',
    name: '灰尘雨',
    bg: 'img/weather/texture-fallout-bg.png',
    fg: 'img/weather/texture-fallout-fg.png',
    raining: true,
    flash: false
  },
  {
    id: 'water',
    name: '水面',
    bg: 'img/water/texture-bg.png',
    fg: 'img/water/texture-fg.png',
    raining: true,
    flash: false
  }
]

const strengths: Record<Strength, { name: string; minR: number; maxR: number; maxDrops: number }> = {
  light: { name: '轻雨', minR: 12, maxR: 28, maxDrops: 220 },
  normal: { name: '标准', minR: 24, maxR: 52, maxDrops: 520 },
  heavy: { name: '大雨', minR: 34, maxR: 72, maxDrops: 900 }
}

// 首页现在是一个完整展示台：左边调功能，右边看效果。
export default function Index() {
  const navigate = useNavigate()
  const [mode, setMode] = useState<Mode>('image')
  const [presetId, setPresetId] = useState(weatherPresets[0].id)
  const [strength, setStrength] = useState<Strength>('normal')

  const preset = useMemo(
    () => weatherPresets.find((item) => item.id === presetId) ?? weatherPresets[0],
    [presetId]
  )
  const rainStrength = strengths[strength]

  // key 变化时会重新创建 Rain，这样切换模式、贴图、雨量后能立刻看到新效果。
  const rainKey = `${mode}-${preset.id}-${strength}-${preset.raining ? 'rain' : 'clear'}`

  return (
    <main className='showcase'>
      <aside className='showcase-panel'>
        <div>
          <p className='eyebrow'>Aling Rain</p>
          <h1>雨景功能展示</h1>
        </div>

        <section className='control-section'>
          <h2>渲染模式</h2>
          <div className='segmented'>
            <button className={mode === 'image' ? 'active' : ''} onClick={() => setMode('image')}>
              图片雨景
            </button>
            <button className={mode === 'video' ? 'active' : ''} onClick={() => setMode('video')}>
              视频雨景
            </button>
          </div>
        </section>

        <section className='control-section'>
          <h2>天气贴图</h2>
          <div className='preset-grid'>
            {weatherPresets.map((item) => (
              <button
                key={item.id}
                className={preset.id === item.id ? 'preset active' : 'preset'}
                onClick={() => setPresetId(item.id)}
              >
                <span className={`swatch swatch-${item.id}`} />
                {item.name}
              </button>
            ))}
          </div>
        </section>

        <section className='control-section'>
          <h2>雨量大小</h2>
          <div className='segmented'>
            {(Object.keys(strengths) as Strength[]).map((key) => (
              <button
                key={key}
                className={strength === key ? 'active' : ''}
                onClick={() => setStrength(key)}
              >
                {strengths[key].name}
              </button>
            ))}
          </div>
        </section>

        <section className='control-section'>
          <h2>调试入口</h2>
          <button className='wide-button' onClick={() => navigate('rainDrops')}>
            雨滴贴图合成
          </button>
        </section>

        <section className='control-section'>
          <h2>已接入能力</h2>
          <div className='feature-list'>
            <span>Canvas 水滴</span>
            <span>WebGL 折射</span>
            <span>视频素材</span>
            <span>鼠标视差</span>
            <span>贴图切换</span>
          </div>
        </section>
      </aside>

      <section className='stage'>
        <Rain
          key={rainKey}
          title={`${mode === 'video' ? '视频雨景' : '图片雨景'} / ${preset.name} / ${rainStrength.name}`}
          useVideo={mode === 'video'}
          bg={preset.bg}
          fg={preset.fg}
          minR={rainStrength.minR}
          maxR={rainStrength.maxR}
          maxDrops={rainStrength.maxDrops}
          raining={preset.raining}
          rainChance={preset.id === 'storm' ? 0.45 : undefined}
          rainLimit={preset.id === 'storm' ? 5 : undefined}
          dropletsRate={preset.raining ? undefined : 0}
          trailRate={preset.id === 'storm' ? 2.5 : undefined}
          flash={preset.flash}
          autoStart
        />
      </section>
    </main>
  )
}
