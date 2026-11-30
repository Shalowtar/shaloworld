/**
 * 游戏清单 —— 加游戏就在数组里追加一条，页面会自动列出。
 * 页面先照着「项目」的结构留好，游戏之后再放进来。
 */
export interface Game {
  name: string;
  /** 游戏目录里的大类，例如 逆向 / 解谜 / 休闲；省掉时归到「游戏」 */
  category?: string;
  summary: string;
  tags: string[];
  /** 筹备中 / 可游玩 / 已下架 */
  status?: string;
  /** 游戏页面地址 */
  href?: string;
}

export const GAMES: Game[] = [];
