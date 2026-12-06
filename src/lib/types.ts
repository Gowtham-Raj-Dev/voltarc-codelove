export type ScreenOrientation = "horizontal" | "vertical" | "both";

export interface GameCardData {
  slug: string;
  title: string;
  shortDesc: string;
  genres: string[];
  tags?: string[];
  preview: string;
  icon: string;
  desktop: boolean;
  android: boolean;
  ios: boolean;
  mobile: boolean;
  orientation: ScreenOrientation;
  iap: boolean;
  rank: number;
  idNum: number;
  /** Set for GameMonetize games without a page of their own: they play on /play/?g=<hash>. */
  href?: string;
}

export type GameSource = "playgama" | "gamemonetize";

export interface FullGameRecord extends GameCardData {
  id: string;
  /** Which catalog serves (and pays for) the game. */
  source: GameSource;
  description: string;
  howToPlayText: string;
  gameURL: string;
  playgamaGameUrl: string;
  allow: string;
  tags: string[];
  languages: string[];
  gender: string[];
  hasVideo: boolean;
}

export interface CompactIndexGame {
  s: string;
  t: string;
  d: string;
  g: string[];
  tg: string[];
  p: string;
  ic: string;
  pl: number;
  o: "h" | "v" | "b";
  iap: 0 | 1;
  r: number;
  n: number;
}

export interface GenreMeta {
  slug: string;
  label: string;
  count: number;
  preview: string;
  featuredGameSlug: string;
}

export interface TagMeta {
  slug: string;
  label: string;
  count: number;
}

export interface EditorialCollection {
  slug: string;
  title: string;
  subtitle: string;
  accent: "violet" | "lime" | "purple";
  games: GameCardData[];
  count: number;
}

export interface CatalogMeta {
  totalGames: number;
  totalGenres: number;
  totalTags: number;
  totalPortrait: number;
  totalHorizontal: number;
  totalMobile: number;
  totalIap: number;
  totalGameMonetize: number;
  /** Every playable GameMonetize game, the ones with pages included (/more-games/). */
  totalMoreGames: number;
  clid: string;
  genres: GenreMeta[];
  tags: TagMeta[];
  trendingCategorySlugs: string[];
  heroGames: GameCardData[];
  sections: {
    trending: GameCardData[];
    mostPlayed: GameCardData[];
    newNoteworthy: GameCardData[];
    best3d: GameCardData[];
    mobileCollection: GameCardData[];
    puzzleBrain: GameCardData[];
    drivingRacing: GameCardData[];
    cozyRelaxing: GameCardData[];
    randomPool: GameCardData[];
  };
  collections: EditorialCollection[];
}
