import { create } from 'zustand';
import { SuperMenu, Menu, MenuFlatNode } from '@/infrastructure/graphql/generated';

// import from common
import { IAppList } from '@/common/interfaces';
import { getAppListFromSuperMenus } from '@/common/utils';

export interface MenuState {
  isLoaded: boolean;
  superMenus: SuperMenu[];
  flatMenus: MenuFlatNode[];
  menus: Menu[];
  appList: IAppList[];
  setSuperMenus: (superMenus: SuperMenu[]) => void;
  setFlatMenus: (menus: MenuFlatNode[]) => void;
  setMenus: (menus: Menu[]) => void;
  clearAll: () => void;
  clearMenus: () => void;
  clearSuperMenu: () => void;
  setIsLoaded: (isLoaded: boolean) => void;
}

export const useMenuStore = create<MenuState>((set) => ({
  isLoaded: false,
  superMenus: [],
  flatMenus: [],
  menus: [],
  appList: [],
  setSuperMenus: (superMenus: SuperMenu[]) =>
    set((state: MenuState) => {
      return {
        ...state,
        superMenus,
        appList: getAppListFromSuperMenus(superMenus),
      };
    }),
  setMenus: (menus: Menu[]) =>
    set((state: MenuState) => {
      return { ...state, menus };
    }),
  setFlatMenus: (flatMenus) => set({ flatMenus }),
  clearMenus: () =>
    set((state: MenuState) => {
      return { ...state, menus: [] };
    }),
  clearSuperMenu: () =>
    set((state: MenuState) => {
      return { ...state, superMenus: [] };
    }),
  clearAll: () => set({ superMenus: [], flatMenus: [], menus: [], appList: [], isLoaded: false }),
  setIsLoaded: (isLoaded: boolean) =>
    set((state: MenuState) => ({
      ...state,
      isLoaded,
    })),
}));
