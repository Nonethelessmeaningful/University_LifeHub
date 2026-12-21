import { createSSRApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'

// #ifdef H5
import { installH5ButtonA11y } from './utils/h5-a11y'

installH5ButtonA11y()
// #endif

export function createApp() {
  const app = createSSRApp(App)
  app.use(createPinia())
  return {
    app,
  }
}
