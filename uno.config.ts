import { defineConfig, presetUno } from 'unocss'

export default defineConfig({
  presets: [presetUno()],
  theme: {
    colors: {
      forest: '#1d4b3b',
      paper: '#f4f0e6',
      clay: '#c3532c',
    },
  },
})
