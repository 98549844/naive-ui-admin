<template>
  <!-- 弹窗/按钮还原 Bootstrap3，走 naive 的组件主题变量，不再用 !important 覆盖组件内部样式 -->
  <n-config-provider :theme-overrides="aceDialogTheme">
    <div class="ace-calendar">
    <div class="page-header">
      <h2 class="page-title">
        Full Calendar 6
        <small>›› with draggable and editable events</small>
      </h2>
    </div>

    <div class="calendar-search">
      <label class="search-label" for="calendarMonthPicker">Calendar Search</label>
      <n-date-picker
        v-model:formatted-value="monthValue"
        type="month"
        clearable
        value-format="yyyy-MM"
        style="width: 180px"
        @update:formatted-value="onMonthPick"
      />
    </div>

    <div class="calendar-body">
      <div class="calendar-main">
        <div ref="calendarEl" class="calendar-canvas"></div>
      </div>

      <aside class="calendar-side">
        <div class="side-title">Draggable events</div>
        <div ref="externalEl" class="external-events">
          <div
            v-for="item in externalEvents"
            :key="item.title"
            class="external-event"
            :class="item.className"
          >
            <n-icon :size="14" class="drag-ico"><MoveOutline /></n-icon>
            {{ item.title }}
          </div>
        </div>
        <n-checkbox v-model:checked="removeAfterDrop" class="remove-check">
          Remove after drop
        </n-checkbox>
      </aside>
    </div>

    <!-- 新建事件（样式对齐旧页 Bootstrap3 弹窗） -->
    <n-modal
      v-model:show="showCreate"
      preset="card"
      class="new-event-modal"
      style="width: 600px"
      title="New Event:"
    >
      <div class="create-range">From {{ createRange.start }} to {{ createRange.end }}</div>
      <n-radio-group v-model:value="createForm.level" size="large" class="level-group">
        <n-radio
          v-for="item in levels"
          :key="item.value"
          :value="item.value"
          :class="'ne-radio ne-radio-' + item.value"
        >
          {{ item.label }}
        </n-radio>
      </n-radio-group>
      <n-input
        v-model:value="createForm.event"
        class="ne-textarea"
        type="textarea"
        placeholder="New Event"
        resize="vertical"
        :autosize="{ minRows: 3, maxRows: 8 }"
        @keydown.enter.shift.prevent="submitCreate"
      />
      <template #footer>
        <n-space justify="end">
          <n-button @click="cancelCreate">取消</n-button>
          <n-button type="primary" :loading="saving" @click="submitCreate">确定</n-button>
        </n-space>
      </template>
    </n-modal>

    <!-- 事件详情 / 编辑 -->
    <n-modal v-model:show="showDetail" preset="card" style="width: 520px" title="Event">
      <n-input
        v-model:value="detailForm.event"
        type="textarea"
        :readonly="!editing"
        :autosize="{ minRows: 8, maxRows: 12 }"
      />
      <template #footer>
        <n-space justify="space-between" style="width: 100%">
          <n-button v-if="!editing" type="error" quaternary @click="removeCurrentEvent">delete</n-button>
          <n-space>
            <template v-if="editing">
              <n-button @click="editing = false">取消</n-button>
              <n-button type="primary" :loading="saving" @click="saveCurrentEvent">保存</n-button>
            </template>
            <template v-else>
              <n-button @click="editing = true">edit</n-button>
              <n-button type="primary" @click="showDetail = false">确定</n-button>
            </template>
          </n-space>
        </n-space>
      </template>
    </n-modal>

    <!-- 拖入外部事件的提示 -->
    <n-modal v-model:show="showDropTip" preset="card" style="width: 420px" title="External event">
      <div>{{ dropTip }}</div>
      <template #footer>
        <n-space justify="end">
          <n-button type="primary" @click="showDropTip = false">确定</n-button>
        </n-space>
      </template>
    </n-modal>

    <!-- 未来 3 天提醒（旧页在加载当月事件时弹出的 Calendar reminder） -->
    <n-modal
      v-model:show="showReminder"
      preset="card"
      class="calendar-reminder-modal"
      style="width: 520px"
      title="Calendar reminder"
    >
      <p class="reminder-head">未来3天日程提醒（按日期分组）：</p>
      <div v-for="group in reminders" :key="group.date" class="reminder-group">
        <h4>{{ group.date }}</h4>
        <ul>
          <li v-for="(name, index) in group.events" :key="`${group.date}-${index}`">{{ name }}</li>
        </ul>
      </div>
      <template #footer>
        <n-space justify="end">
          <n-button type="primary" @click="showReminder = false">确定</n-button>
        </n-space>
      </template>
    </n-modal>
    </div>
  </n-config-provider>
</template>

<script setup lang="ts">
  import { onBeforeUnmount, onMounted, reactive, ref } from 'vue';
  import { NButton, NCheckbox, NConfigProvider, NDatePicker, NIcon, NInput, NModal, NRadio, NRadioGroup, NSpace, useMessage } from 'naive-ui';
  import { Calendar } from '@fullcalendar/core';
  import type { EventClickArg, EventDropArg, EventInput } from '@fullcalendar/core';
  import dayGridPlugin from '@fullcalendar/daygrid';
  import timeGridPlugin from '@fullcalendar/timegrid';
  import interactionPlugin, { Draggable } from '@fullcalendar/interaction';
  import { MoveOutline } from '@vicons/ionicons5';
  import {
    deleteEvent,
    dropEvent,
    getCurrentMonthEvents,
    getEventsByMonth,
    newEvent,
    updateEvent,
    type CalendarEvent,
  } from '@/api/calendar';

  defineOptions({ name: 'CalendarPage' });

  /**
   * 旧 Ace 用的是 Bootstrap3：弹窗标题 16px/700/#333、边线 #e5e5e5、圆角 4px，
   * 按钮 34px 高、圆角 4px，默认按钮白底 #ccc 边，主按钮 #3276b1（hover #2a6496 / 边框 #285e8e）。
   * 这些全部是 naive 的组件主题变量能表达的，只在本页生效（作用域覆盖）。
   */
  const aceDialogTheme = {
    Card: {
      borderRadius: '4px',
      borderColor: '#e5e5e5',
      titleTextColor: '#333',
      titleFontWeight: '700',
      titleFontSizeSmall: '16px',
      titleFontSizeMedium: '16px',
      titleFontSizeLarge: '16px',
      titleFontSizeHuge: '16px',
    },
    Button: {
      borderRadiusMedium: '4px',
      // 默认按钮（取消 / today 等）
      color: '#fff',
      colorHover: '#f5f5f5',
      colorPressed: '#ebebeb',
      border: '1px solid #ccc',
      borderHover: '1px solid #adadad',
      borderPressed: '1px solid #adadad',
      textColor: '#333',
      textColorHover: '#333',
      textColorPressed: '#333',
      // 主按钮（确定 / 保存）
      colorPrimary: '#3276b1',
      colorHoverPrimary: '#2a6496',
      colorPressedPrimary: '#285e8e',
      borderPrimary: '1px solid #285e8e',
      borderHoverPrimary: '1px solid #285e8e',
      borderPressedPrimary: '1px solid #285e8e',
      textColorPrimary: '#fff',
      textColorHoverPrimary: '#fff',
      textColorPressedPrimary: '#fff',
    },
  };

  const message = useMessage();

  const calendarEl = ref<HTMLElement | null>(null);
  const externalEl = ref<HTMLElement | null>(null);
  let calendarApi: Calendar | null = null;
  let externalDraggable: Draggable | null = null;

  // label-* 与旧页 Ace 的 label 配色一一对应
  const levels = [
    { value: 'info', label: 'info', className: 'label-info' },
    { value: 'success', label: 'success', className: 'label-success' },
    { value: 'important', label: 'important', className: 'label-important' },
    { value: 'normal', label: 'normal', className: 'label-grey' },
    { value: 'event', label: 'event', className: 'label-purple' },
  ];

  const externalEvents = [
    { title: 'My Event 1', className: 'label-grey' },
    { title: 'My Event 2', className: 'label-success' },
    { title: 'My Event 3', className: 'label-danger' },
    { title: 'My Event 4', className: 'label-purple' },
    { title: 'My Event 5', className: 'label-yellow' },
    { title: 'My Event 6', className: 'label-pink' },
    { title: 'My Event 7', className: 'label-info' },
  ];

  const removeAfterDrop = ref(false);
  const monthValue = ref<string | null>(null);

  const showCreate = ref(false);
  const showDetail = ref(false);
  const showDropTip = ref(false);
  const showReminder = ref(false);
  const saving = ref(false);
  const editing = ref(false);

  const createRange = reactive({ start: '', end: '' });
  const createForm = reactive({ event: '', level: 'info', startDate: '', endDate: '' });
  const detailForm = reactive({ event: '', id: 0 });

  const dropTip = ref('');
  const reminders = ref<Array<{ date: string; events: string[] }>>([]);

  function classNameOf(level: string): string {
    const hit = levels.find((item) => item.value === level);
    return hit ? hit.className : 'label-info';
  }

  function toEventInput(item: CalendarEvent): EventInput {
    const rawId = item.Id ?? item.id;
    const hasId = rawId !== undefined && rawId !== null;
    return {
      // FullCalendar v6 会把 undefined 的 id 变成字符串 "undefined"，必须过滤
      ...(hasId ? { id: String(rawId) } : {}),
      title: item.event,
      start: item.startDate,
      end: item.endDate,
      className: classNameOf(item.level),
      extendedProps: hasId ? { eventId: rawId } : {},
    };
  }

  // 用时间戳绕开 alova 的 GET 内存缓存（否则新建/删除后重新拉当月还是旧数据）
  function bustFix(): number {
    return Date.now();
  }

  // 已加载的「年-月」，用于 datesSet 去重（同一个月不重复请求）
  let loadedKey = '';
  // 请求序号：快速翻月时丢弃过期响应，避免旧月份的数据盖掉新月份
  let loadSeq = 0;

  function monthKey(year: number, month: number): string {
    return `${year}-${String(month).padStart(2, '0')}`;
  }

  function applyEvents(list: CalendarEvent[]) {
    calendarApi?.removeAllEvents();
    list.forEach((item) => calendarApi?.addEvent(toEventInput(item)));
  }

  /*
   * 首次进入：照旧页 calendar.html 的做法，先拉一次 getCurrentMonthEvents（后端返回前/当/后三个月），
   * 既用于渲染首屏事件，也用来弹「未来 3 天提醒」。
   * 不能只靠 FullCalendar 的 datesSet —— 该回调在部分时序下（首帧/隐藏容器）可能拿不到数据，导致首屏空白。
   */
  async function loadInitialWindow() {
    const seq = ++loadSeq;
    try {
      const list = ((await getCurrentMonthEvents(bustFix())) || []) as CalendarEvent[];
      if (seq !== loadSeq) return;
      applyEvents(list);
      loadedKey = monthKey(new Date().getFullYear(), new Date().getMonth() + 1);
      buildReminders(list);
    } catch (e) {
      message.error((e as Error).message || '加载日历事件失败');
    }
  }

  function buildReminders(list: CalendarEvent[]) {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const groups: Record<string, string[]> = {};
    list.forEach((item) => {
      const start = new Date(item.startDate);
      if (Number.isNaN(start.getTime())) return;
      const eventDay = new Date(start.getFullYear(), start.getMonth(), start.getDate());
      const days = (eventDay.getTime() - today.getTime()) / (1000 * 60 * 60 * 24);
      if (days >= 0 && days <= 3) {
        const key = item.startDate;
        if (!groups[key]) groups[key] = [];
        groups[key].push(item.event);
      }
    });
    reminders.value = Object.keys(groups)
      .sort()
      .map((date) => ({ date, events: groups[date].sort() }));
    if (reminders.value.length) showReminder.value = true;
  }

  async function loadMonth(year: number, month: number, force = false) {
    const key = monthKey(year, month);
    if (!force && key === loadedKey) return;
    // 先占位，避免同一月份的并发 datesSet 请求重复打后端
    loadedKey = key;
    const seq = ++loadSeq;
    try {
      const list = ((await getEventsByMonth(year, month, bustFix())) || []) as CalendarEvent[];
      if (seq !== loadSeq) return;
      applyEvents(list);
    } catch (e) {
      message.error((e as Error).message || '加载按月事件失败');
    }
  }

  function onMonthPick(value: string | null) {
    if (!value) return;
    const [yearStr, monthStr] = value.split('-');
    const year = Number(yearStr);
    const month = Number(monthStr);
    if (!year || !month) return;
    const key = monthKey(year, month);
    // 选的是当前已加载的月份时，gotoDate 不会触发 datesSet，这里补一次刷新
    if (key === loadedKey) {
      loadMonth(year, month, true);
    }
    calendarApi?.gotoDate(new Date(year, month - 1, 1));
  }

  function openCreate(arg: { startStr: string; endStr: string }) {
    createRange.start = arg.startStr;
    createRange.end = arg.endStr;
    createForm.event = '';
    createForm.level = 'info';
    createForm.startDate = arg.startStr;
    createForm.endDate = arg.endStr;
    showCreate.value = true;
    calendarApi?.unselect();
  }

  function cancelCreate() {
    showCreate.value = false;
    calendarApi?.unselect();
  }

  async function submitCreate() {
    if (!createForm.event.trim()) {
      message.warning('请输入事件内容');
      return;
    }
    saving.value = true;
    try {
      const created = await newEvent({
        event: createForm.event.trim(),
        startDate: createForm.startDate,
        endDate: createForm.endDate,
        level: createForm.level,
      });
      calendarApi?.addEvent({
        id: created?.id !== undefined ? String(created.id) : undefined,
        title: createForm.event.trim(),
        start: createForm.startDate,
        end: createForm.endDate,
        className: classNameOf(createForm.level),
        extendedProps: { eventId: created?.id },
      } as EventInput);
      showCreate.value = false;
      calendarApi?.unselect();
      message.success('事件已创建');
    } catch (e) {
      message.error((e as Error).message || '创建事件失败');
    } finally {
      saving.value = false;
    }
  }

  function openDetail(arg: EventClickArg) {
    const rawId = arg.event.id;
    if (!rawId || rawId === 'undefined') {
      message.warning('该事件缺少 id，无法编辑');
      return;
    }
    detailForm.id = Number(rawId);
    detailForm.event = arg.event.title;
    editing.value = false;
    showDetail.value = true;
  }

  async function saveCurrentEvent() {
    if (!detailForm.event.trim()) {
      message.warning('事件内容不能为空');
      return;
    }
    saving.value = true;
    try {
      await updateEvent({ id: detailForm.id, event: detailForm.event.trim() });
      const ev = calendarApi?.getEventById(String(detailForm.id));
      ev?.setProp('title', detailForm.event.trim());
      editing.value = false;
      showDetail.value = false;
      message.success('事件已更新');
    } catch (e) {
      message.error((e as Error).message || '更新事件失败');
    } finally {
      saving.value = false;
    }
  }

  async function removeCurrentEvent() {
    saving.value = true;
    try {
      await deleteEvent({ id: detailForm.id });
      calendarApi?.getEventById(String(detailForm.id))?.remove();
      showDetail.value = false;
      message.success('事件已删除');
    } catch (e) {
      message.error((e as Error).message || '删除事件失败');
    } finally {
      saving.value = false;
    }
  }

  // 拖拽 / 改期：失败则回滚到原位
  async function onEventDrop(info: EventDropArg) {
    const rawId = info.event.id;
    const id = rawId && rawId !== 'undefined' ? rawId : null;
    if (!id) {
      message.error('事件缺少 id，已撤销拖拽');
      info.revert();
      return;
    }
    const startIso = info.event.start ? info.event.start.toISOString() : null;
    const endIso = info.event.end ? info.event.end.toISOString() : startIso;
    if (!startIso || !endIso) {
      message.error('事件缺少日期，已撤销拖拽');
      info.revert();
      return;
    }
    try {
      await dropEvent({ id, startDate: startIso, endDate: endIso });
      message.success('事件时间已更新');
    } catch (e) {
      message.error((e as Error).message || '更新时间失败');
      info.revert();
    }
  }

  function onExternalDrop(info: { dateStr: string; draggedEl: HTMLElement; allDay: boolean }) {
    dropTip.value = `External event dropped on ${info.dateStr} (allDay: ${info.allDay})`;
    showDropTip.value = true;
    if (removeAfterDrop.value) {
      info.draggedEl.parentNode?.removeChild(info.draggedEl);
    }
  }

  onMounted(() => {
    if (!calendarEl.value) return;
    const now = new Date();
    monthValue.value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    // 先占住当前月份，避免首次 datesSet 与 loadInitialWindow 重复请求
    loadedKey = monthKey(now.getFullYear(), now.getMonth() + 1);

    calendarApi = new Calendar(calendarEl.value, {
      plugins: [dayGridPlugin, timeGridPlugin, interactionPlugin],
      initialView: 'dayGridMonth',
      contentHeight: 700,
      selectMirror: true,
      themeSystem: 'standard',
      headerToolbar: {
        left: 'prev,next today',
        center: 'title',
        right: 'dayGridMonth,timeGridWeek,timeGridDay',
      },
      editable: true,
      droppable: true,
      selectable: true,
      events: [],
      select: openCreate,
      eventClick: openDetail,
      eventDrop: onEventDrop,
      drop: onExternalDrop,
      datesSet: (arg) => {
        // 点击 prev/next/today 走这里：同步月份选择器并重新按可见月份拉数据
        const year = arg.view.currentStart.getFullYear();
        const month = arg.view.currentStart.getMonth() + 1;
        monthValue.value = `${year}-${String(month).padStart(2, '0')}`;
        loadMonth(year, month);
      },
    });
    calendarApi.render();

    // 首屏事件不依赖 datesSet，主动拉一次（同时生成未来 3 天提醒）
    loadInitialWindow();

    // 外部事件拖拽（替代旧页 jQuery UI draggable）
    if (externalEl.value) {
      externalDraggable = new Draggable(externalEl.value, {
        itemSelector: '.external-event',
        eventData: (el) => ({ title: (el.innerText || '').trim() }),
      });
    }
  });

  onBeforeUnmount(() => {
    externalDraggable?.destroy();
    calendarApi?.destroy();
  });
</script>

<style lang="less">
  @import url('./calendar.less');
</style>
