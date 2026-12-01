import { defineStore } from 'pinia';
import { store } from '@/store';
import { ACCESS_TOKEN, CURRENT_USER, IS_SCREENLOCKED } from '@/store/mutation-types';

import { getUserInfoApi, loginApi, logoutApi } from '@/api/auth';
import type { CurrentUser, LoginParams, PermissionItem } from '@/api/auth';
import { storage } from '@/utils/Storage';

/**
 * 当前用户信息。
 * 后端 /naive/admin_info 的形状见 src/api/auth.ts 的 CurrentUser，
 * 这里保留 Record 兜底，避免上个版本存进 localStorage 的旧结构在读取时报类型错。
 */
export type UserInfoType = Partial<CurrentUser> & Record<string, any>;

export interface IUserState {
  token: string;
  username: string;
  welcome: string;
  avatar: string;
  permissions: PermissionItem[];
  roles: string[];
  info: UserInfoType;
}

export const useUserStore = defineStore({
  id: 'app-user',
  state: (): IUserState => ({
    token: storage.get(ACCESS_TOKEN, ''),
    username: '',
    welcome: '',
    avatar: '',
    permissions: [],
    roles: [],
    info: storage.get(CURRENT_USER, {}),
  }),
  getters: {
    getToken(): string {
      return this.token;
    },
    getAvatar(): string {
      return this.avatar;
    },
    getNickname(): string {
      return this.username;
    },
    getPermissions(): PermissionItem[] {
      return this.permissions;
    },
    getRoles(): string[] {
      return this.roles;
    },
    getUserInfo(): UserInfoType {
      return this.info;
    },
    /** ADMIN 门控：旧页面用 currentUser.roleGroup.contains('ADMIN') 判断 */
    isAdmin(): boolean {
      return this.roles.some((role) => role.toUpperCase().includes('ADMIN'));
    },
  },
  actions: {
    setToken(token: string) {
      this.token = token;
    },
    setAvatar(avatar: string) {
      this.avatar = avatar;
    },
    setPermissions(permissions: PermissionItem[]) {
      this.permissions = permissions;
    },
    setUserInfo(info: UserInfoType) {
      this.info = info;
      this.username = info.username || info.userAccount || '';
      this.roles = info.roles || [];
    },

    /** 登录：成功后持久化 token 与用户信息，并返回后端给的完整对象（含 token） */
    async login(params: LoginParams): Promise<CurrentUser> {
      const result = await loginApi(params);
      const ex = 7 * 24 * 60 * 60;
      storage.set(ACCESS_TOKEN, result.token, ex);
      storage.set(CURRENT_USER, result, ex);
      storage.set(IS_SCREENLOCKED, false);
      this.setToken(result.token || '');
      this.setUserInfo(result);
      this.setPermissions(result.permissions || []);
      this.setAvatar(result.avatar || '');
      return result;
    },

    /** 拉取当前用户（路由守卫每次刷新页面都会调用） */
    async getInfo(): Promise<CurrentUser> {
      const result = await getUserInfoApi();
      // 后端在 RBAC 补齐前只给最小权限集；为空也不要抛错，否则整站进不去
      this.setPermissions(result.permissions || []);
      this.setUserInfo(result);
      this.setAvatar(result.avatar || '');
      return result;
    },

    /** 登出：先通知后端注销 sa-token，再清本地状态（后端失败不阻塞前端登出） */
    async logout() {
      try {
        await logoutApi();
      } catch {
        // 忽略：会话本来就失效时也会走到这里
      }
      this.setPermissions([]);
      this.setUserInfo({});
      this.setToken('');
      this.setAvatar('');
      storage.remove(ACCESS_TOKEN);
      storage.remove(CURRENT_USER);
    },
  },
});

// Need to be used outside the setup
export function useUser() {
  return useUserStore(store);
}
