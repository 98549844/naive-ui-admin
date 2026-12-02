import { Alova } from '@/utils/http/alova/index';

/**
 * 日历事件。后端 Jackson 3 默认按字段名序列化，主键字段返回的是 `Id`（大写），
 * 不是 `id`，所以这里两个都声明为可选，读取时统一兜底。
 */
export interface CalendarEvent {
  Id?: number;
  id?: number;
  event: string;
  startDate: string;
  endDate: string;
  level: string;
}

export interface CalendarEventInput {
  event: string;
  startDate: string;
  endDate: string;
  level: string;
}

// 表单提交：后端 4 个写接口里前三个是 @ModelAttribute，必须 x-www-form-urlencoded
const FORM_HEADERS = { 'Content-Type': 'application/x-www-form-urlencoded' };

function toForm(data: Recordable): string {
  const params = new URLSearchParams();
  Object.entries(data).forEach(([key, value]) => {
    if (value !== undefined && value !== null) params.append(key, String(value));
  });
  return params.toString();
}

// 当月事件（含未来 3 天提醒数据）
export function getCurrentMonthEvents(cacheBust?: number) {
  const suffix = cacheBust ? `?t=${cacheBust}` : '';
  return Alova.Get<CalendarEvent[]>(`/rest/calendar/getCurrentMonthEvents${suffix}`);
}

// 按月取事件（前后各一个月窗口）
export function getEventsByMonth(year: number, month: number, cacheBust?: number) {
  const suffix = cacheBust ? `?t=${cacheBust}` : '';
  return Alova.Get<CalendarEvent[]>(`/rest/calendar/getEventsBy/${year}/${month}${suffix}`);
}

// 新建事件，返回 {id,event,startDate,endDate,level}
export function newEvent(data: CalendarEventInput) {
  return Alova.Post<{ id: number }>('/rest/calendar/newEvent', toForm(data), {
    headers: FORM_HEADERS,
  });
}

// 更新事件标题
export function updateEvent(data: { id: number | string; event: string }) {
  return Alova.Post<boolean>('/rest/calendar/updateEvent', toForm(data), {
    headers: FORM_HEADERS,
  });
}

// 删除事件
export function deleteEvent(data: { id: number | string }) {
  return Alova.Post<boolean>('/rest/calendar/deleteEvent', toForm(data), {
    headers: FORM_HEADERS,
  });
}

// 拖拽 / 缩放后改期：唯一一个 @RequestBody(JSON) 的接口
export function dropEvent(data: { id: number | string; startDate: string; endDate: string }) {
  return Alova.Post<boolean>('/rest/calendar/dropEvent', JSON.stringify(data), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}
