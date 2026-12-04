<template>
  <div class="ace-report">
    <div class="page-header">
      <h1>
        <a href="#" @click.prevent="backToList">Issue Report</a>
        <small>
          <i class="ace-fa icon-double-angle">&#xf101;</i>
          New Issue
        </small>
      </h1>
    </div>

    <h4 class="section-title"><b>Mark Down Editor</b></h4>

    <div class="form-horizontal">
      <div class="form-group">
        <label class="control-label" for="report-subject">Subject:</label>
        <div class="control-input">
          <input id="report-subject" v-model="subject" type="text" placeholder="New Issue" />
        </div>
      </div>
      <div class="form-group">
        <label class="control-label" for="report-level">Level:</label>
        <div class="control-input">
          <select id="report-level" v-model="level">
            <option value=""></option>
            <option v-for="item in levels" :key="item" :value="item">{{ item }}</option>
          </select>
        </div>
      </div>
    </div>

    <div class="editor-panel">
      <div class="panel-heading">
        <h4 class="panel-title">
          <i class="ace-fa">&#xf105;</i>
          Editor MD:
          <small>live editing with preview</small>
        </h4>
      </div>
      <div class="panel-body">
        <div :id="editorContainerId">
          <textarea style="display: none" :value="initialContent"></textarea>
        </div>
        <div class="wizard-actions">
          <button type="button" class="btn btn-success" :disabled="committing" @click="commit">
            Commit
            <i class="ace-fa">&#xf061;</i>
          </button>
        </div>
      </div>
    </div>

    <!-- 提交结果：旧页 artDialog + 3 秒倒计时跳回列表 -->
    <n-modal v-model:show="resultShow" preset="card" class="report-dialog" style="width: 460px" :title="resultTitle">
      <div class="dialog-body">
        {{ resultMessage }}
        <div v-if="countdown > 0" class="countdown">剩余 <b>{{ countdown }}</b> 秒, 自动跳转列表...</div>
      </div>
      <template #footer>
        <div class="dialog-actions">
          <n-button @click="resultShow = false">留在此页</n-button>
          <n-button type="primary" @click="backToList">立即跳转</n-button>
        </div>
      </template>
    </n-modal>

    <n-modal v-model:show="alertShow" preset="card" class="report-dialog" style="width: 430px" :title="alertTitle">
      <div class="dialog-body">{{ alertContent }}</div>
      <template #footer>
        <div class="dialog-actions">
          <n-button type="primary" @click="alertShow = false">好的</n-button>
        </div>
      </template>
    </n-modal>
  </div>
</template>

<script lang="ts" setup>
  import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
  import { useRouter } from 'vue-router';
  import { NButton, NModal } from 'naive-ui';
  import { createReport } from '@/api/reports';
  import { mountReportEditor, ReportEditor } from './editor';
  import './reports.less';

  defineOptions({ name: 'ReportNewIssuePage' });

  const router = useRouter();
  const levels = ['SUGGESTION', 'WARNING', 'ERROR', 'CRITICAL', 'FATAL', 'INFO'];
  const editorContainerId = 'report-new-editor';

  // 与旧页 newIssue.html 的 tempContent 完全一致（editor.md 的示例模板）
  const initialContent =
    '[TOC]\n\n#### Disabled options\n\n- TeX (Based on KaTeX);\n- Emoji;\n- Task lists;\n- HTML tags decode;\n- Flowchart and Sequence Diagram;';

  const subject = ref('');
  const level = ref('INFO');
  const committing = ref(false);

  const resultShow = ref(false);
  const resultTitle = ref('');
  const resultMessage = ref('');
  const countdown = ref(0);

  const alertShow = ref(false);
  const alertTitle = ref('');
  const alertContent = ref('');

  let editor: ReportEditor | null = null;
  let timer: number | undefined;

  function alertDialog(title: string, content: string) {
    alertTitle.value = title;
    alertContent.value = content;
    alertShow.value = true;
  }

  function clearTimer() {
    if (timer) {
      window.clearInterval(timer);
      timer = undefined;
    }
  }

  function backToList() {
    clearTimer();
    router.push('/reports');
  }

  function openResultDialog(title: string, message: string) {
    resultTitle.value = title;
    resultMessage.value = message;
    countdown.value = 3;
    resultShow.value = true;
    clearTimer();
    timer = window.setInterval(() => {
      countdown.value -= 1;
      if (countdown.value <= 0) {
        clearTimer();
        resultShow.value = false;
        router.push('/reports');
      }
    }, 1000);
  }

  async function commit() {
    if (!subject.value.trim()) {
      alertDialog('请填写标题', '标题不能为空, 请先填写再提交!');
      return;
    }
    if (!level.value) {
      alertDialog('请选择级别', '请先选择 issue 的级别, 默认会选中 INFO。');
      return;
    }
    committing.value = true;
    try {
      await createReport({
        subject: subject.value.trim(),
        level: level.value,
        content: editor?.getMarkdown() ?? '',
      });
      openResultDialog('提交成功', 'Issue 已提交成功, 3 秒后跳转到列表页...');
    } catch (e) {
      alertDialog('提交失败', e instanceof Error ? e.message : 'commit issue failed');
    } finally {
      committing.value = false;
    }
  }

  onMounted(async () => {
    await nextTick();
    editor = await mountReportEditor(editorContainerId, initialContent);
  });

  onBeforeUnmount(() => {
    clearTimer();
    editor?.destroy();
    editor = null;
  });
</script>

<style lang="less" scoped>
  .section-title {
    margin: 0 0 4px;
    font-size: 18px;
    font-weight: 400;
    line-height: 36px;
    color: #669fc7;
  }

  .report-dialog {
    .dialog-body {
      font-size: 14px;
      color: #333;
    }

    .countdown {
      margin-top: 6px;
      font-size: 12px;
      color: #999;

      b {
        color: #d9534f;
      }
    }

    .dialog-actions {
      display: flex;
      gap: 8px;
      justify-content: flex-end;
    }
  }
</style>
