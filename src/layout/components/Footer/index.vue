<template>
  <div class="page-footer">
    <div class="copyright">
      <span class="ace">Ace</span> Application &copy; 1986-{{ currentYear }}
    </div>
  </div>
</template>

<script lang="ts" setup>
  defineProps<{ collapsed?: boolean }>();

  // 与旧 footer 一致: 年份动态取当前年
  const currentYear = new Date().getFullYear();
</script>

<style lang="less" scoped>
  .page-footer {
    //margin: 28px 0 24px 0;
    padding: 0 16px;
    text-align: center;

    .copyright {
      color: #808695;
      font-size: 14px;

      .ace {
        color: #428bca;
        font-weight: bolder;
      }
    }
  }
</style>
