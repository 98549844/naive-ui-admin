/**
 * jquery 2.1.4 没有自带类型声明，项目里也不需要 jQuery 的类型推导：
 * 只被 editormd 通过 window.jQuery 全局使用，这里给一个最小声明避免 TS 报错。
 */
declare module 'jquery' {
  const jq: any;
  export default jq;
}
