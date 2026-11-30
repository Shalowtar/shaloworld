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
    slug: 'ink-snake',
    name: '墨蛇',
    category: '休闲',
    summary: '纸面贪吃蛇。吃朱砂点，长一寸；撞墙或咬到自己，这一局就结束。玩法之后再放进来。',
    tags: ['贪吃蛇', 'Canvas'],
    status: '筹备中',
    cover: '/images/games/ink-snake.svg',
  },
  {
    slug: 'number-grid',
    name: '数格',
    category: '解谜',
    summary: '网格解谜。规则还没定，先把第二个位置占住，等下一局想好再补。',
    tags: ['网格', '逻辑'],
    status: '筹备中',
    cover: '/images/games/number-grid.svg',
  },
];
