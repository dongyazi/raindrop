import Rain from '../src/core'

declare global {
  interface Window {
    AlingRain: typeof Rain
  }
}

window.AlingRain = Rain

export default Rain
