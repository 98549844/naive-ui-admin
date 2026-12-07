<template>
  <div class="nextdoc-page">
    <iframe
      :src="frameSrc"
      class="nextdoc-iframe"
      title="NextDoc API 文档"
      allow="clipboard-read; clipboard-write"
    ></iframe>
  </div>
</template>

<script lang="ts" setup>
  const frameSrc = import.meta.env.VITE_GLOB_DOC_URL || '/doc.html';
</script>

<style lang="less" scoped>
  .nextdoc-page {
    width: 100%;
    height: calc(100vh - 120px);
    min-height: 520px;
    overflow: hidden;
    background: #fff;
  }

  .nextdoc-iframe {
    display: block;
    width: 100%;
    height: 100%;
    border: 0;
  }
</style>
