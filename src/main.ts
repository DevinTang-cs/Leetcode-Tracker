import { createApp } from 'vue'
import '@fontsource/unbounded/500.css'
import '@fontsource/unbounded/600.css'
import '@fontsource/unbounded/700.css'
import '@fontsource/noto-sans-sc/400.css'
import '@fontsource/noto-sans-sc/500.css'
import '@fontsource/noto-sans-sc/700.css'
import '@fontsource/noto-sans-sc/900.css'
import App from './App.vue'
import './style.css'
import { initUserData } from './stores/tracker'

initUserData()
createApp(App).mount('#app')
