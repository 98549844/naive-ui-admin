<template>
  <!-- 旧页 ace/modules/rrweb/list.html：回放列表 + Playback 标签弹窗播放 + 删除 -->
  <div class="ace-recorder">
    <div class="page-header">
      <h1 id="playback-list">Playback List</h1>
      <br />
      <h5 class="red2">注意: 若影片图片不能显示, 表示图片已被删除, 非系统故障</h5>
    </div>

    <div class="row">
      <div class="col-xs-12">
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>帐号</th>
                <th>用户名</th>
                <th>
                  <i class="ace-fa">&#xf017;</i>
                  记录时间
                </th>
                <th>
                  <i class="ace-fa">&#xf04b;</i>
                  播放
                </th>
                <th>记录人</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in events" :key="item.uuid">
                <td>{{ item.userAccount }}</td>
                <td>{{ item.userName }}</td>
                <td>{{ item.createdDate }}</td>
                <td>
                  <a href="#" @click.prevent="openPlayer(item)">
                    <span class="label-info">Playback</span>
                  </a>
                </td>
                <td>{{ item.recorder }}</td>
                <td>
                  <button class="btn-delete" title="删除" @click="confirmDelete(item)">
                    <i class="ace-fa">&#xf014;</i>
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <n-modal
      v-model:show="showPlayer"
      preset="card"
      title="回放"
      :bordered="false"
      style="width: 1072px; max-width: 96vw"
      @before-leave="cancelPendingRequest"
      @after-leave="destroyPlayer"
    >
      <div
        v-if="loading"
        style="padding: 40px 0; text-align: center; font-size: 14px; color: #888"
      >
        回放数据加载中，请稍候…
      </div>
      <div v-show="!loading" ref="playerEl" class="rrweb-player-host" style="width: 100%; min-height: 656px"></div>
    </n-modal>
  </div>
</template>

<script lang="ts" setup>
  import { nextTick, onBeforeUnmount, ref } from 'vue';  import { useDialog, useMessage } from 'naive-ui';
  import rrwebPlayer from 'rrweb-player';
  import 'rrweb-player/dist/style.css';
  import { deletePlayback, fetchPlaybackEvents, getPlaybackEvents, type PlaybackEvent } from '@/api/recorder';

  defineOptions({ name: 'RecorderPlayback' });

  const message = useMessage();
  const dialog = useDialog();

  const events = ref<PlaybackEvent[]>([]);
  const showPlayer = ref(false);
  const loading = ref(false);
  const playerEl = ref<HTMLElement | null>(null);
  let player: any = null;
  let requestSeq = 0;
  let requestController: AbortController | null = null;

  async function loadEvents() {
    try {
      events.value = await getPlaybackEvents();
    } catch {
      message.error('加载回放列表失败');
    }
  }

  /** 关闭弹窗/切换影片时取消上一笔还没回来的请求，避免旧请求覆盖新回放 */
  function cancelPendingRequest() {
    requestSeq += 1;
    requestController?.abort();
    requestController = null;
  }

  /** 旧页点 Playback -> fetch 事件流 -> new rrwebPlayer({ target, props: { events } }) */
  async function openPlayer(item: PlaybackEvent) {
    cancelPendingRequest();
    const seq = requestSeq;
    const controller = new AbortController();
    requestController = controller;

    showPlayer.value = true;
    loading.value = true;
    try {
      const records = await fetchPlaybackEvents(item.userAccount, item.uuid, controller.signal);
      if (seq !== requestSeq || !showPlayer.value) return;
      if (!records || records.length === 0) {
        message.warning('该回放没有可播放数据');
        showPlayer.value = false;
        return;
      }
      // 先让容器显示出来(隐藏容器里 rrweb-player 量不到尺寸)，再等下个 tick 挂载
      loading.value = false;
      await nextTick();
      if (seq !== requestSeq || !showPlayer.value) return;
      destroyPlayer();
      if (!playerEl.value) {
        showPlayer.value = false;
        return;
      }
      player = new rrwebPlayer({
        target: playerEl.value,
        props: { events: records },
      });
    } catch (error) {
      if (seq !== requestSeq || (error as Error)?.name === 'AbortError') return;
      console.error('playback failed:', error);
      message.error('回放加载失败');
      showPlayer.value = false;
    } finally {
      if (seq === requestSeq) {
        loading.value = false;
        requestController = null;
      }
    }
  }

  function destroyPlayer() {
    if (player) {
      try {
        player.$destroy?.();
      } catch {
        /* 组件已卸载 */
      }
      player = null;
    }
    if (playerEl.value) playerEl.value.innerHTML = '';
  }

  /** 旧页 artDialog 二次确认「确定删除影片 ?」，删除成功整页刷新 */
  function confirmDelete(item: PlaybackEvent) {
    dialog.warning({
      title: '删除',
      content: '确定删除影片 ?',
      positiveText: '确定',
      negativeText: '取消',
      onPositiveClick: async () => {
        try {
          const ok = await deletePlayback(item.uuid);
          if (ok) {
            await loadEvents();
          } else {
            message.error('删除失败');
          }
        } catch {
          message.error('删除失败');
        }
      },
    });
  }

  onBeforeUnmount(() => {
    cancelPendingRequest();
    destroyPlayer();
  });

  void loadEvents();
</script>

<style lang="less" scoped>
  @import './recorder.less';
</style>


