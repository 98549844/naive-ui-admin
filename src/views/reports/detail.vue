<template>
  <div class="ace-report">
    <div class="page-header">
      <h1>
        <a href="#" @click.prevent="backToList">Issue Report</a>
        <small>
          <i class="ace-fa icon-double-angle">&#xf101;</i>
          {{ canEdit ? 'Edit Issue' : 'View Issue' }}
          <span class="field-chip header-chip">#{{ reportId }}</span>
        </small>
      </h1>
    </div>

    <template v-if="report">
      <h4 class="section-title">
        <b>{{ canEdit ? 'Mark Down Editor' : 'Report Content' }}</b>
      </h4>

      <div class="detail-meta">
        <i class="ace-fa">&#xf024;</i>&nbsp; Status: <b>{{ report.status }}</b>
        &nbsp;|&nbsp;
        <i class="ace-fa">&#xf007;</i>&nbsp; Reporter: <b>{{ report.reporter || '-' }}</b>
        &nbsp;|&nbsp;
        <i class="ace-fa">&#xf073;</i>&nbsp; Report Date: <b>{{ report.reportDate || '-' }}</b>
        &nbsp;|&nbsp;
        <i class="ace-fa">&#xf017;</i>&nbsp; Last Update: <b>{{ report.updateDate || '-' }}</b>
      </div>

      <!-- 本人：可编辑 -->
      <div v-if="canEdit" class="form-horizontal">
        <div class="form-group">
          <label class="control-label" for="report-subject">Subject:</label>
          <div class="control-input">
            <input id="report-subject" v-model="subject" type="text" placeholder="Subject" />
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

      <!-- 非本人：只读 -->
      <div v-else class="form-horizontal">
        <div class="form-group">
          <label class="control-label">Subject:</label>
          <div class="read-subject">{{ report.subject }}</div>
        </div>
        <div class="form-group">
          <label class="control-label">Level:</label>
          <div class="control-input">
            <span class="field-chip">{{ report.level }}</span>
          </div>
        </div>
        <div class="read-mode-tip">
          <i class="ace-fa">&#xf02d;</i>
          Read Mode — Only reporter <b>{{ report.reporter }}</b> can edit issue.
        </div>
      </div>

      <!-- 编辑模式：Editor.md -->
      <div v-if="canEdit" class="editor-panel">
        <div class="panel-heading">
          <h4 class="panel-title">
            <i class="ace-fa">&#xf105;</i>
            Editor MD:
            <small>live editing with preview</small>
          </h4>
        </div>
        <div class="panel-body">
          <div :id="editorContainerId">
            <textarea style="display: none" :value="report.content"></textarea>
          </div>
          <div class="wizard-actions">
            <button type="button" class="btn btn-success" :disabled="saving" @click="save">
              Save
              <i class="ace-fa">&#xf061;</i>
            </button>
            <a class="btn btn-default" style="margin-left: 6px" @click.prevent="backToList">Cancel</a>
            <span class="save-tip">{{ saveTip }}</span>
          </div>
        </div>
      </div>

      <!-- 查看模式：markdown 静态渲染 -->
      <div v-else>
        <div class="report-content-static" :class="{ empty: !renderedHtml }" v-html="renderedHtml || '(no content)'"></div>
        <div class="wizard-actions view-actions">
          <button type="button" class="btn btn-default" @click="backToList">
            <i class="ace-fa">&#xf060;</i>
            Back to list
          </button>
        </div>
      </div>
    </template>

    <div v-else-if="loading" class="loading-tip">正在加载 issue ...</div>

    <!-- 保存结果：旧页 artDialog + 3 秒倒计时跳回列表 -->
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
  import { useRoute, useRouter } from 'vue-router';
  import { NButton, NModal } from 'naive-ui';
  import { getReportDetail, ReportRow, updateReport } from '@/api/reports';
  import { mountReportEditor, renderMarkdown, ReportEditor } from './editor';
  import './reports.less';

  defineOptions({ name: 'ReportDetailPage' });

  const route = useRoute();
  const router = useRouter();
  const reportId = Number(route.params.reportId);
  const levels = ['SUGGESTION', 'WARNING', 'ERROR', 'CRITICAL', 'FATAL', 'INFO'];
  const editorContainerId = 'report-editor-md';

  const report = ref<ReportRow | null>(null);
  const canEdit = ref(false);
  const loading = ref(true);
  const saving = ref(false);
  const saveTip = ref('');
  const subject = ref('');
  const level = ref('');
  const renderedHtml = ref('');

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

  function backToList() {
    clearTimer();
    router.push('/reports');
  }

  function clearTimer() {
    if (timer) {
      window.clearInterval(timer);
      timer = undefined;
    }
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

  async function load() {
    loading.value = true;
    try {
      const data = await getReportDetail(reportId);
      report.value = data.report;
      canEdit.value = data.canEdit;
      subject.value = data.report.subject;
      level.value = data.report.level;
      renderedHtml.value = canEdit.value ? '' : renderMarkdown(data.report.content || '');
      if (canEdit.value) {
        await nextTick();
        editor = await mountReportEditor(editorContainerId, data.report.content || '');
      }
    } catch (e) {
      alertDialog('加载失败', e instanceof Error ? e.message : 'report load failed');
    } finally {
      loading.value = false;
    }
  }

  async function save() {
    if (!subject.value.trim()) {
      alertDialog('请填写标题', '标题不能为空, 请先填写再保存!');
      return;
    }
    if (!level.value) {
      alertDialog('请选择级别', '请先选择 issue 的级别, 再保存。');
      return;
    }
    saving.value = true;
    saveTip.value = '';
    try {
      await updateReport(reportId, {
        subject: subject.value.trim(),
        level: level.value,
        content: editor?.getMarkdown() ?? '',
      });
      openResultDialog('保存成功', 'Issue 已更新, 3 秒后跳转到列表页...');
    } catch (e) {
      alertDialog('保存失败', e instanceof Error ? e.message : 'update report failed');
    } finally {
      saving.value = false;
    }
  }

  onMounted(load);

  onBeforeUnmount(() => {
    clearTimer();
    editor?.destroy();
    editor = null;
  });
</script>

<style lang="less" scoped>
  .header-chip {
    margin-left: 8px;
  }

  .section-title {
    margin: 0 0 4px;
    font-size: 18px;
    font-weight: 400;
    line-height: 36px;
    color: #669fc7;
  }

  .read-subject {
    padding-top: 7px;
    font-size: 16px;
    font-weight: bold;
  }

  .view-actions {
    margin-top: 14px;
  }

  .save-tip {
    margin-left: 8px;
    font-size: 12px;
    color: #999;
  }

  .loading-tip {
    padding: 20px 0;
    color: #999;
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
