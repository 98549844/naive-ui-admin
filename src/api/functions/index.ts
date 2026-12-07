/**
 * Functions 三个演示页的数据接口，沿用旧站后端：
 * - WebFluxRestController  /rest/webflux/typing      （text/event-stream 逐字符推送）
 * - RateLimiterRestController /rest/rateLimiter/tryAcquire
 * - EChartRestController   /rest/echart/get
 * 旧页分别用 EventSource / jQuery.ajax，这里保持原生 fetch + EventSource。
 */

/** WebFlux 打字机 SSE 地址（同源，走 vite 的 /rest 代理到 8088） */
export const TYPING_SSE_URL = '/rest/webflux/typing';

/** 旧站 RespResult 的原始结构，ok=false 时 HTTP 仍是 200 */
export interface AceRespResult<T> {
  code: number;
  data: T;
  message: string;
  ok: boolean;
}

/** 触发一次限流尝试；返回原始 RespResult，页面要按旧页显示 message || data */
export async function tryAcquire(): Promise<AceRespResult<string | null>> {
  const response = await fetch('/rest/rateLimiter/tryAcquire', {
    method: 'GET',
    credentials: 'same-origin',
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) throw new Error(await response.text());
  return response.json();
}

export interface EChartRow {
  id: number;
  month: string;
  type: string;
  total_garment_pcs: number;
  arrived_garment_pcs: number;
  arrived_garment_pcs_rate: number;
  crd_less_than_15_count: number;
  crd_less_than_20_count: number;
  psdd_less_than_15_count: number;
  psdd_less_than_20_count: number;
}

/** E-Chart 示例数据（后端写死的 12 条） */
export async function getEChartData(): Promise<EChartRow[]> {
  const response = await fetch('/rest/echart/get', {
    method: 'GET',
    credentials: 'same-origin',
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) throw new Error(`echart/get -> HTTP ${response.status}`);
  const payload: AceRespResult<EChartRow[]> = await response.json();
  if (!payload?.ok) throw new Error(payload?.message || 'echart/get failed');
  return payload.data;
}
