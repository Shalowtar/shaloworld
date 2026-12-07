/**
 * 友链清单 —— 加人就在数组里追加一条，页面会自动多一张卡片。
 * avatar 放在 public/images/friends/ 下。
 */
/** 友链分类，取值与文章分类一致，页面上可用来筛选 */
export type FriendCat = 'Web' | 'Reverse' | 'Pwn' | 'Crypto' | 'Misc';

export interface Friend {
  /** 显示的名字 */
  name: string;
  /** 站点地址 */
  url: string;
  /** 头像，相对于 public 的路径 */
  avatar: string;
  /** 名字下面的淡色注释 */
  note: string;
  /** 主攻方向 */
  cat: FriendCat;
}

export const FRIENDS: Friend[] = [
  {
    name: 'QiongMo',
    url: 'https://qiongmo0631.github.io/',
    avatar: '/images/friends/qiongmo.jpg',
    note: '一个Web同学',
    cat: 'Web',
  },
  {
    name: 'TheGolden',
    url: 'https://the-g0lden.top',
    avatar: '/images/friends/thegolden.jpg',
    note: '一个Web同学',
    cat: 'Web',
  },
  {
    name: 'UtMoon',
    url: 'https://moonlit-ctf.deed.page/',
    avatar: '/images/friends/utmoon.jpg',
    note: '一个Pwn同学',
    cat: 'Pwn',
  },
];
