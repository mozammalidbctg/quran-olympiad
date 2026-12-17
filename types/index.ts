export type WordItem = {
  arabic: string;
  transliteration: string;
  english: string;
  bangla: string;
};

export type Ayah = {
  number: number;
  arabic: string;
  transliteration: string;
  english: string;
  bangla: string;
  words: WordItem[];
};

export type Surah = {
  id: number;
  quranNumber: number;
  islandOrder: number;
  nameArabic: string;
  nameBangla: string;
  nameEnglish: string;
  meaningEn: string;
  meaningBn: string;
  revelationType: "Makki" | "Madani";
  revelationTypeBn: string;
  ayahCount: number;
  emoji: string;
  islandTitle: string;
  islandTitleBn: string;
  storyEn: string;
  storyBn: string;
  olympiadFacts: string[];
  themes: string[];
  ayahs: Ayah[];
};

export type QuizQuestion = {
  id: number;
  surahId: number;
  level: number;
  category: "Story & Facts" | "Word Meaning" | "Ayah & Theme" | "Olympiad Challenge";
  questionBn: string;
  questionEn: string;
  options: { bn: string; en: string }[];
  answer: number;
  explanationBn: string;
  explanationEn: string;
};
