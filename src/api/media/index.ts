import { Alova } from '@/utils/http/alova/index';

/**
 * Media 视频墙。后端出口是 `MediaNaiveController`（/naive/media/*），
 * 行为对齐旧 `ace/tool-pages/media.html`：上传到 videos 目录、FFmpeg 切 m3u8、缩略图、播放、删除。
 */
export interface MediaItem {
  fileName: string;
  ext: string;
  /** uploaded = 已上传未切片（旧页显示默认图 + 切片按钮）；fragment = 已切片可播放 */
  status: string;
  owner: string;
  size?: number;
}

/** 取视频列表：ADMIN 拿全部，普通用户只拿自己的（后端按角色判断） */
export function getMediaList() {
  // 与 gallery 一样关掉 GET 内存缓存，切完片/删完必须拿到最新列表
  return Alova.Get<MediaItem[]>('/naive/media/list', { cacheFor: 0 });
}

/** 上传单个视频。旧页 Dropzone 每个文件带一个 uuid，切片接口按文件名找视频 */
export function uploadMedia(file: File, uuid: string) {
  const form = new FormData();
  form.append('files', file);
  form.append('uuid', uuid);
  return Alova.Post<string[]>('/naive/media/upload', form);
}

/** FFmpeg 切片（旧页的 purple refresh 按钮），返回切片后的列表 */
export function fragmentMedia(uuid: string) {
  return Alova.Get<MediaItem[]>(`/naive/media/fragment/${uuid}`, { cacheFor: 0, timeout: 600000 });
}

/** 删除视频：原文件 + 数据 + m3u8 目录 */
export function deleteMedia(uuid: string) {
  return Alova.Delete<boolean>(`/naive/media/${uuid}`);
}

/** 缩略图地址（status=uploaded 时后端会退回 error 占位图，所以旧页用 default 图代替） */
export function mediaThumbnailUrl(fileName: string, token: string) {
  return `/naive/media/thumbnail/${fileName}?token=${token}`;
}

/** 未切片视频的默认占位图 */
export function mediaDefaultUrl(token: string) {
  return `/naive/media/default?token=${token}`;
}

/** HLS 播放清单（清单里的 key / ts 都是相对路径，浏览器会解析到同目录） */
export function mediaPlaylistUrl(uuid: string, token: string) {
  return `/naive/media/stream/${uuid}/ts/index.m3u8?token=${token}`;
}
