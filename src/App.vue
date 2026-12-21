<script setup lang="ts">
import { onBeforeUnmount, watch } from 'vue'
import { useUiStore } from '@/stores/ui'
import './styles/global.scss'

const ui = useUiStore()

// #ifdef H5
watch(
  () => ui.isOverlayOpen,
  (open) => {
    if (typeof document !== 'undefined') {
      document.body.style.overflow = open ? 'hidden' : ''
    }
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  if (typeof document !== 'undefined') document.body.style.overflow = ''
})
// #endif
</script>

<style>
/* 全局 token 与基础样式位于 src/styles/global.scss，由入口统一引入。 */
</style>
