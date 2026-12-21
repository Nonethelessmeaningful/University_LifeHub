<script setup lang="ts">
import { useCampusStore } from '@/stores/campus'

const campus = useCampusStore()
</script>

<template>
  <view class="hero">
    <text class="hero__eyebrow">上海交通大学 · 校园生活服务</text>
    <text class="hero__title">
      把校园，<text class="hero__title-accent">吃明白。</text>
    </text>
    <text class="hero__desc">{{ campus.campus.shortName }}校区，从早餐到夜宵，找到此刻最想吃的。</text>
  </view>
</template>

<style scoped>
.hero {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding: 16px 20px 15px;
  overflow: hidden;
  background:
    radial-gradient(105% 150% at 100% 0%, var(--forest-soft) 0%, transparent 56%),
    var(--bg);
}

.hero__eyebrow {
  color: var(--forest-text);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.45;
  letter-spacing: 0.02em;
}

.hero__title {
  display: block;
  margin-top: 6px;
  color: var(--ink);
  font-family: var(--font-display);
  font-size: 35px;
  font-weight: 700;
  line-height: 1.18;
  letter-spacing: -0.045em;
  white-space: nowrap;
}

.hero__title-accent {
  color: var(--forest-text);
}

.hero__desc {
  margin-top: 8px;
  color: var(--muted);
  font-size: 13.5px;
  line-height: 1.55;
  letter-spacing: 0;
}

@media (max-width: 360px) {
  .hero {
    padding-right: 16px;
    padding-left: 16px;
  }

  .hero__title {
    font-size: 31px;
  }

  .hero__desc {
    font-size: 12.5px;
  }
}
</style>
