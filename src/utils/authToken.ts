/** 与 utils/http/alova 一致：token 存在 localStorage/sessionStorage 的 ACCESS-TOKEN 里，请求头键名为 satoken */
export function getAuthToken(): string {
  for (const store of [window.localStorage, window.sessionStorage]) {
    const raw = store.getItem('ACCESS-TOKEN');
    if (!raw) {
      continue;
    }
    try {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.value) {
        return parsed.value;
      }
    } catch {
      return raw;
    }
  }
  return '';
}
