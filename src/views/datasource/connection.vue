<template>
  <div class="ace-datasource">
    <div class="page-header">
      <h1>
        <a href="javascript:void(0)">Connection</a>
      </h1>
    </div>

    <div class="form-horizontal">
      <div class="form-group">
        <label class="control-label">URL:</label>
        <div class="field">
          <input v-model="form.url" type="text" class="form-control" />
        </div>
      </div>
      <div class="form-group">
        <label class="control-label">Username:</label>
        <div class="field">
          <input v-model="form.username" type="text" class="form-control" />
        </div>
      </div>
      <div class="form-group">
        <label class="control-label">Password:</label>
        <div class="field">
          <input v-model="form.password" type="text" class="form-control" />
        </div>
      </div>
    </div>

    <button class="btn btn-lg btn-success" :disabled="testing" @click="connect">
      <i class="ace-fa">&#xf00c;</i>
      connection
    </button>
  </div>
</template>

<script lang="ts" setup>
  import { reactive, ref } from 'vue';
  import { testConnection } from '@/api/datasource';
  import { openAlert } from './dialog';
  import './datasource.less';

  const form = reactive({
    url: 'jdbc:mysql://localhost:3388/ace',
    username: 'root',
    password: '',
  });

  const testing = ref(false);

  async function connect() {
    testing.value = true;
    try {
      const data: any = await testConnection({ ...form });
      openAlert('Connection status', 'Connection status: ' + data?.connectionStatus);
    } catch (e: any) {
      openAlert('Connect exception', 'Exception: ' + (e?.message || '未知错误'));
    } finally {
      testing.value = false;
    }
  }
</script>
