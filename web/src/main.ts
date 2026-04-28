import { createApp } from 'vue'
import Antd from 'ant-design-vue'
import 'ant-design-vue/dist/reset.css'
import './styles/tokens.css'
import App from './App.vue'
import IconFont from './components/common/IconFont.vue'

function loadSvgSprite() {
  fetch(new URL('./assets/iconfont.svg', import.meta.url).href)
    .then((r) => r.text())
    .then((svg) => {
      const div = document.createElement('div')
      div.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'
      div.innerHTML = svg
      document.body.insertBefore(div, document.body.firstChild)
    })
}

loadSvgSprite()

const app = createApp(App)
app.component('IconFont', IconFont)
app.use(Antd)
app.mount('#app')
