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
    category: '解谜',
    summary: '三档难度扫墨。左键翻开，右键插旗；数字周围的旗子插够数，再左键数字格，就能一次翻开周围。',
    tags: ['扫墨', '逻辑'],
    status: '可游玩',
    cover: '/images/games/minesweeper.svg',
    href: '/game/minesweeper/',
  },
];
