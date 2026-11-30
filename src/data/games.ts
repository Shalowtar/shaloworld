/**
 * 游戏清单 —— 加游戏就在数组里追加一条，页面会自动列出。
 * 分类和标签只属于游戏，不会进入文章的分类页、标签页或目录。
 */
export interface Game {
  slug: string;
  name: string;
  /** 游戏自己的分类，例如 休闲 / 解谜；省掉时归到「游戏」 */
  category?: string;
  summary: string;
  /** 游戏自己的标签，只在游戏页显示 */
  tags: string[];
  /** 筹备中 / 可游玩 / 已下架 */
  status?: string;
  /** 封面图，放在 public/images/games/ 下 */
  cover: string;
  /** 游戏页面地址；还在筹备时留空 */
  href?: string;
}

export const GAMES: Game[] = [
  {
    slug: 'minesweeper',
    name: '扫墨',
    category: '益智',
    summary: '扫墨游戏，左键踩，右键倒朱墨，别踩错墨了。墨水可能没那么多，有时候写的字还会脱色。',
    tags: ['益智'],
    status: '可游玩',
    cover: '/images/games/minesweeper.svg',
    href: '/game/minesweeper/',
  },
  {
    slug: 'xzcxm',
    name: '贪吃的小朱',
    category: '休闲',
    summary: '小朱贪吃小墨，吃得越多身子越长、颜色越深，最深也只到偏暗的朱色。三档难度，可选散石或石阵。',
    tags: ['休闲', '贪吃蛇'],
    status: '可游玩',
    cover: '/images/games/xzcxm.svg',
    href: '/game/xzcxm/',
  },
];
