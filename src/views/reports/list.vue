<template>
  <div class="ace-report">
    <div class="page-header">
      <h1>
        Issue Report
        <small>
          <i class="ace-fa icon-double-angle">&#xf101;</i>
          List
        </small>
      </h1>
    </div>

    <a class="new-issue" href="#" @click.prevent="router.push('/reports/issue')">
      <button type="button" class="btn btn-success">New Issue</button>
    </a>

    <div class="widget-box">
      <div class="widget-header">
        <h4 class="widget-title">Report search criteria</h4>
      </div>
      <div class="widget-body">
        <div class="widget-main">
          <div class="search-bar">
            <select v-model="level" class="level-select">
              <option value="">-- ALL --</option>
              <option v-for="item in levels" :key="item" :value="item">{{ item }}</option>
            </select>
            <input
              v-model="criteria"
              class="criteria-input"
              type="text"
              placeholder="搜索内容 (留空则 list all)"
              @keydown.enter.prevent="doSearch"
            />
            <button type="button" class="btn btn-info btn-sm" @click="doSearch">
              <i class="ace-fa">&#xf002;</i>
              Search
            </button>
            <button type="button" class="btn btn-default btn-sm" title="把 level 与搜索内容都清空, 触发 list all" @click="clearSearch">
              <i class="ace-fa">&#xf12d;</i>
              Clear
            </button>
            <span class="search-summary">{{ summary }}</span>
          </div>
        </div>
      </div>
    </div>

    <div class="table-wrap">
      <table class="table">
        <colgroup>
          <col style="width: 77px" />
          <col style="width: 194px" />
          <col style="width: 78px" />
          <col style="width: 199px" />
          <col style="width: 101px" />
          <col style="width: 199px" />
          <col style="width: 185px" />
        </colgroup>
        <thead>
          <tr>
            <th>Level</th>
            <th class="col-subject">Subject</th>
            <th class="col-status">Status</th>
            <th><i class="ace-fa">&#xf017;</i> Last Date</th>
            <th>Reporter</th>
            <th><i class="ace-fa">&#xf017;</i> Report Date</th>
            <th class="col-operation">Operation</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.reportId">
            <td>{{ row.level }}</td>
            <td>
              <a href="#" @click.prevent="openDetail(row.reportId)">{{ row.subject }}</a>
            </td>
            <td>{{ row.status }}</td>
            <td>{{ row.updateDate || '' }}</td>
            <td>{{ row.reporter }}</td>
            <td>{{ row.reportDate || '' }}</td>
            <td>
              <div class="btn-group op-group">
                <button type="button" class="btn btn-success" title="Follow up">
                  <i class="ace-fa">&#xf00c;</i>
                </button>
                <button type="button" class="btn btn-info" title="Open" @click="openDetail(row.reportId)">
                  <i class="ace-fa">&#xf040;</i>
                </button>
                <button type="button" class="btn btn-danger" title="Delete" @click="askDelete(row)">
                  <i class="ace-fa">&#xf014;</i>
                </button>
                <button type="button" class="btn btn-warning" title="Flag">
                  <i class="ace-fa">&#xf024;</i>
                </button>
              </div>
            </td>
          </tr>
          <tr v-if="!rows.length && !loading">
            <td colspan="7" class="center text-muted">没有匹配的 issue 记录</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 旧页删除确认（artDialog） -->
    <n-modal v-model:show="deleteShow" preset="card" class="report-dialog" style="width: 430px" title="Delete issue report">
      <div class="dialog-body">Are you confirm to delete issue report !</div>
      <template #footer>
        <div class="dialog-actions">
          <n-button @click="deleteShow = false">Cancel</n-button>
          <n-button type="primary" :loading="deleting" @click="doDelete">Confirm</n-button>
        </div>
      </template>
    </n-modal>

    <!-- 提示框 -->
    <n-modal v-model:show="alertShow" preset="card" class="report-dialog" style="width: 430px" :title="alertTitle">
      <div class="dialog-body">{{ alertContent }}</div>
      <template #footer>
        <div class="dialog-actions">
          <n-button type="primary" @click="alertShow = false">OK</n-button>
        </div>
      </template>
    </n-modal>
  </div>
</template>

<script lang="ts" setup>
  import { onMounted, ref } from 'vue';
  import { useRouter } from 'vue-router';
  import { NButton, NModal } from 'naive-ui';
  import { deleteReport, getReportList, ReportRow } from '@/api/reports';
  import './reports.less';

  defineOptions({ name: 'ReportListPage' });

  const router = useRouter();
  const levels = ['SUGGESTION', 'WARNING', 'ERROR', 'CRITICAL', 'FATAL', 'INFO'];

  const level = ref('');
  const criteria = ref('');
  const rows = ref<ReportRow[]>([]);
  const loading = ref(false);
  const summary = ref('');

  const deleteShow = ref(false);
  const deleting = ref(false);
  const deleteTarget = ref<ReportRow | null>(null);

  const alertShow = ref(false);
  const alertTitle = ref('');
  const alertContent = ref('');

  function alertDialog(title: string, content: string) {
    alertTitle.value = title;
    alertContent.value = content;
    alertShow.value = true;
  }

  async function doSearch() {
    loading.value = true;
    summary.value = '查询中...';
    try {
      rows.value = (await getReportList(level.value, criteria.value)) || [];
      summary.value = '共 ' + rows.value.length + ' 条记录';
    } catch (e) {
      summary.value = '查询失败:' + (e instanceof Error ? e.message : 'network error');
      alertDialog('查询失败', e instanceof Error ? e.message : '请求失败');
    } finally {
      loading.value = false;
    }
  }

  /** 首次进页与旧页一致: 直接展示服务端返回的列表, 不显示 search summary */
  async function loadInitial() {
    loading.value = true;
    try {
      rows.value = (await getReportList('', '')) || [];
    } catch (e) {
      alertDialog('查询失败', e instanceof Error ? e.message : '请求失败');
    } finally {
      loading.value = false;
    }
  }

  function clearSearch() {
    level.value = '';
    criteria.value = '';
    doSearch();
  }

  function openDetail(reportId: number) {
    router.push(`/reports/detail/${reportId}`);
  }

  function askDelete(row: ReportRow) {
    deleteTarget.value = row;
    deleteShow.value = true;
  }

  async function doDelete() {
    const target = deleteTarget.value;
    if (!target) {
      return;
    }
    deleting.value = true;
    try {
      await deleteReport(target.reportId);
      deleteShow.value = false;
      rows.value = rows.value.filter((r) => r.reportId !== target.reportId);
      if (summary.value) {
        summary.value = '共 ' + rows.value.length + ' 条记录';
      }
    } catch (e) {
      alertDialog('删除失败', e instanceof Error ? e.message : 'delete failed');
    } finally {
      deleting.value = false;
    }
  }

  onMounted(loadInitial);
</script>

<style lang="less" scoped>
  .new-issue {
    display: inline-block;
    margin-bottom: 4px;
    text-decoration: none;
  }

  .report-dialog {
    .dialog-body {
      font-size: 14px;
      color: #333;
    }

    .dialog-actions {
      display: flex;
      gap: 8px;
      justify-content: flex-end;
    }
  }
</style>
