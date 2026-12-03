<template>
  <div class="logo" role="link" tabindex="0" title="回到 Index" @click="goHome" @keydown.enter="goHome">
    <!-- 旧 navbar.html 的品牌: Font Awesome 4.5 的 fa-leaf(\f06c) + "Ace Admin"，沿用旧字体文件形状才一致 -->
    <n-icon color="#69AA46" :size="28">
      <i class="ace-fa" aria-hidden="true">&#xf06c;</i>
    </n-icon>
    <h2 v-show="!collapsed" class="title">{{ websiteConfig.title }}</h2>
  </div>
</template>

<script lang="ts" setup>
  import { useRouter } from 'vue-router';
  import { websiteConfig } from '@/config/website.config';
  import { PageEnum } from '@/enums/pageEnum';

  defineProps<{ collapsed?: boolean }>();

  const router = useRouter();

  // 旧 navbar 的 brand 是 <a href="/ace/index.html">, 这里点一下回到 Index
  const goHome = () => {
    if (router.currentRoute.value.path === PageEnum.BASE_HOME) return;
    router.push(PageEnum.BASE_HOME);
  };
</script>

<style lang="less" scoped>
  /* 字体形状要跟旧版一致，只能用旧 FontAwesome 4.5 字体文件；其余尺寸/颜色交给 <n-icon> 的 props */
  .logo {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 64px;
    line-height: 64px;
    overflow: hidden;
    white-space: nowrap;
    cursor: pointer;
    user-select: none;

    &:hover .title {
      color: #fff;
    }

    &:focus-visible {
      outline: 1px solid rgb(255 255 255 / 45%);
      outline-offset: -2px;
    }

    .title {
      margin: 0 0 0 8px;
      font-size: 20px;
      font-weight: 400;
      color: #e6e6e6;
      transition: color 0.2s;
    }
  }
</style>
