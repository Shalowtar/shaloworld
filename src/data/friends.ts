/**
 * 友链清单 —— 加人就在数组里追加一条，页面会自动多一张卡片。
 * avatar 放在 public/images/friends/ 下。
 */
export interface Friend {
  /** 显示的名字 */
  name: string;
  /** 站点地址 */
  url: string;
  /** 头像，相对于 public 的路径 */
  avatar: string;
  /** 名字下面的淡色注释 */
  note: string;
}

export const FRIENDS: Friend[] = [
  {
    name: 'qiongmo',
    url: 'https://qiongmo0631.github.io/',
    avatar: '/images/friends/qiongmo.jpg',
    note: '一个web同学',
  },
  {
    name: 'TheGolden',
    url: 'https://the-g0lden.top',
    avatar: '/images/friends/thegolden.jpg',
    note: '一个web同学',
  },
];