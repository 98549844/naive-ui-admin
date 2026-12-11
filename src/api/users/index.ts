import { Alova } from '@/utils/http/alova/index';

/**
 * 用户管理页（旧 ace/modules/users/users.html）的数据接口。
 * 后端是 UsersPageRestController（/rest/users/page/*），返回 RespResult，
 * alova 的统一拦截器已经按 code === 200 解出 data，这里只声明类型。
 */
export interface UserRow {
  userId: number;
  userAccount: string;
  username: string;
  enabled: boolean;
  status?: string;
  region?: string;
  ip?: string;
  hostName?: string;
  domain?: string;
  email?: string;
  mobile?: string;
  gender?: string;
  remark?: string;
  roleGroup?: string;
  age?: number;
  dateOfBirth?: string;
  loginDateTime?: string;
  expireDate?: string;
  createdDate?: string;
}

export interface RoleItem {
  roleId: number;
  roleCode: string;
  roleName: string;
}

export interface CurrentUserItem {
  userId: number | null;
  userAccount: string;
  username: string;
  roleGroup: string;
}

export interface UsersPageResult {
  users: UserRow[];
  roles: RoleItem[];
  currentUser: CurrentUserItem;
  page: number;
  limit: number;
  isAll: boolean;
  total: number;
  totalPages: number;
  keyword: string;
}

/** 列表 / 搜索 / 翻页共用一个端点；limit=0 表示 ALL */
export function getUsersPage(params: { page: number; limit: number; username?: string }) {
  // 增删改之后必须拿到最新列表，关掉 GET 的内存缓存
  return Alova.Get<UsersPageResult>('/rest/users/page/list', { params, cacheFor: 0 });
}

/** 单个用户的角色码（明细行展开时填充角色下拉） */
export function getUserRoleCodes(userId: number) {
  return Alova.Get<string[]>(`/rest/users/page/roles/${userId}`, { cacheFor: 0 });
}

/** 启用 / 停用账户，返回最新状态（旧页是 GET + 刷新单元格，不整页重载） */
export function toggleUserEnabled(userId: number) {
  return Alova.Get<{ userId: number; enabled: boolean }>('/rest/users/page/enable', {
    params: { userId },
    cacheFor: 0,
  });
}

/** 改账户到期时间，newDateTime 形如 2029-12-01 */
export function updateUserExpire(userId: number, newDateTime: string) {
  return Alova.Post<{ userId: number; expireDate: string }>('/rest/users/page/expire', {
    userId,
    newDateTime,
  });
}

/** 替换角色组：后端约定 body 是 [userId, roleCode, roleCode...]，空则挂 DISABLE */
export function updateUserRoles(userId: number, roleCodes: string[]) {
  return Alova.Post<{ userId: number; roleGroup: string }>('/rest/users/page/roles', [
    String(userId),
    ...roleCodes,
  ]);
}

/** 删除用户（连带 user_roles） */
export function deleteUser(userId: number) {
  return Alova.Get<number>(`/rest/users/page/delete/${userId}`, { cacheFor: 0 });
}

/** 改显示名（PUT + JSON，名字不进 URL） */
export function updateUsername(userAccount: string, username: string) {
  return Alova.Put<{ userId: number; userAccount: string; username: string }>(
    '/rest/users/page/username',
    { userAccount, username }
  );
}

/* ---------------- 个人资料页（旧 ace/modules/users/profile.html） ---------------- */

/** 头像文件：原图 / avatar / icon 三条同一账号前缀，页面只按 -avatar- 渲染 */
export interface AvatarFile {
  fileName: string;
  ext?: string;
}

export interface UserProfileResult {
  user: UserRow;
  roles: RoleItem[];
  avatars: AvatarFile[];
  icon: string;
  self: boolean;
  canEditAvatar: boolean;
}

/** 资料 + 角色 + 头像列表；后端 UsersProfileNaiveController，登录用户在 /naive/** 白名单内自行校验 */
export function getUserProfile(userId: number) {
  return Alova.Get<UserProfileResult>(`/naive/users/profile/${userId}`, { cacheFor: 0 });
}

/** 上传头像（multipart 字段 files），返回最新头像列表 */
export function uploadUserAvatar(userId: number, file: File) {
  const form = new FormData();
  form.append('files', file);
  return Alova.Post<UserProfileResult>(`/naive/users/profile/${userId}/avatar`, form);
}

/** 旋转头像，fileName 形如 account-avatar-<uuid> */
export function rotateUserAvatar(userId: number, direction: 'left' | 'right', fileName: string) {
  return Alova.Get<UserProfileResult>(
    `/naive/users/profile/${userId}/avatar/rotate/${direction}/${fileName}`,
    { cacheFor: 0 }
  );
}

/** 头像图片地址：二进制流走旧站出口（sa-token cookie 鉴权，失败回落到默认头像） */
export function avatarImageUrl(fileName: string, ext?: string) {
  // 库里的 fileName 不含扩展名, 后端按完整文件名找文件, 少了 .jpg 会拿不到图
  const name = ext && !fileName.endsWith(ext) ? `${fileName}${ext}` : fileName;
  return `/ace/users/avatar/get/${name}`;
}
