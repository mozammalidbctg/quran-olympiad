"use client";

const KEY = "quran-olympiad-quest-v2";

export type CompanionId = "falcon" | "lantern" | "camel" | "lion";

export type Progress = {
  xp: number;
  streak: number;
  companion: CompanionId;
  completedAyahs: string[];
  memorizedAyahs: string[];
  completedSurahs: number[];
  bookmarks: string[];
  levelScores: Record<string, number>;
  bestScores: Record<string, number>;
  gamesPlayed: number;
  badges: string[];
};

const defaultProgress: Progress = {
  xp: 0,
  streak: 1,
  companion: "falcon",
  completedAyahs: [],
  memorizedAyahs: [],
  completedSurahs: [],
  bookmarks: [],
  levelScores: {},
  bestScores: {},
  gamesPlayed: 0,
  badges: [],
};

export function readProgress(): Progress {
  if (typeof window === "undefined") return defaultProgress;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultProgress;
    return { ...defaultProgress, ...JSON.parse(raw) };
  } catch {
    return defaultProgress;
  }
}

export function writeProgress(p: Progress) {
  if (typeof window !== "undefined") {
    localStorage.setItem(KEY, JSON.stringify(p));
    window.dispatchEvent(new Event("quest-progress-updated"));
  }
}

export function updateProgress(fn: (p: Progress) => Progress): Progress {
  const updated = fn(readProgress());
  // Automatically check badges
  const badges = new Set(updated.badges);
  if (updated.completedSurahs.length >= 1) badges.add("first_scroll");
  if (updated.completedSurahs.length >= 5) badges.add("five_scrolls");
  if (updated.completedSurahs.length >= 11) badges.add("all_eleven");
  if (updated.gamesPlayed >= 1) badges.add("game_explorer");
  if (updated.gamesPlayed >= 5) badges.add("arena_champion");
  if (Object.values(updated.bestScores).some((s) => s >= 5)) badges.add("olympiad_star");
  if (updated.xp >= 500) badges.add("xp_master");
  updated.badges = Array.from(badges);
  writeProgress(updated);
  return updated;
}

export function getExplorerRank(xp: number): { titleEn: string; titleBn: string; icon: string; nextXp: number } {
  if (xp >= 1000) return { titleEn: "Grand Light Guardian", titleBn: "মহা আলোর রক্ষক", icon: "👑", nextXp: 1500 };
  if (xp >= 600) return { titleEn: "Olympiad Champion", titleBn: "অলিম্পিয়াড চ্যাম্পিয়ন", icon: "🏆", nextXp: 1000 };
  if (xp >= 300) return { titleEn: "Scroll Knight", titleBn: "স্ক্রল নাইট", icon: "🛡️", nextXp: 600 };
  if (xp >= 100) return { titleEn: "Junior Seeker", titleBn: "জুনিয়র অভিযাত্রী", icon: "🧭", nextXp: 300 };
  return { titleEn: "Star Scout", titleBn: "নবীন অভিযাত্রী", icon: "🌟", nextXp: 100 };
}
