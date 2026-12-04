import { Alova } from '@/utils/http/alova/index';

/**
 * Gallery 图片墙。后端出口是 `GalleryNaiveController`（/naive/gallery/*），
 * 行为对齐旧 `ace/tool-pages/gallery.html`：分页取图、上传后压缩、旋转、删除、下载。
 */
export interface GalleryItem {
  fileName: string;
  ext: string;
  owner: string;
  size?: number;
}

/** 分页取图：ADMIN 拿全部，普通用户只拿自己的（后端按角色判断） */
export function getGalleryImages(page: number) {
  // cacheFor: 0 关掉 GET 内存缓存：上传/旋转/删除后必须拿到最新列表，否则图墙不刷新
  return Alova.Get<GalleryItem[]>(`/naive/gallery/list?page=${page}`, { cacheFor: 0 });
}

/**
 * 上传单张图片。旧页 Dropzone 每张图带一个 uuid，压缩接口也按这个 uuid 找文件，
 * 所以这里同样让调用方传入 uuid。
 */
export function uploadGalleryImage(file: File, uuid: string) {
  const form = new FormData();
  form.append('files', file);
  form.append('uuid', uuid);
  return Alova.Post<string[]>('/naive/gallery/upload', form);
}

/** 删除单张图片，参数是 fileName（旧页的 uuid） */
export function deleteGalleryImage(fileName: string) {
  return Alova.Delete<boolean>(`/naive/gallery/${fileName}`);
}

/** 删除当前用户全部图片 */
export function deleteAllGalleryImages() {
  return Alova.Delete<boolean>('/naive/gallery/all');
}

/** 旋转图片，direction 取 left / right，返回旋转后新的 fileName */
export function rotateGalleryImage(fileName: string, direction: 'left' | 'right') {
  return Alova.Get<GalleryItem>(`/naive/gallery/rotate/${direction}/${fileName}`);
}
