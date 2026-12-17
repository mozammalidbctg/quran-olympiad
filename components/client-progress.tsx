"use client";
import { useEffect, useState } from "react";
import { readProgress, getExplorerRank, type Progress } from "@/lib/storage";

export function ProgressSummary() {
  const [p, setP] = useState<Progress | null>(null);
  useEffect(() => setP(readProgress()), []);
  if (!p) return <div className="muted">অগ্রগতি লোড হচ্ছে…</div>;
  const total = Object.values(p.levelScores).reduce((a, b) => a + b, 0);
  const rank = getExplorerRank(p.xp);
  return (
    <div className="stats">
      <div className="stat">
        <b>{p.completedSurahs.length}/11</b>
        <span>সম্পন্ন সূরা (Scrolls)</span>
      </div>
      <div className="stat">
        <b>{p.xp} XP</b>
        <span>{rank.icon} {rank.titleBn}</span>
      </div>
      <div className="stat">
        <b>{p.gamesPlayed}</b>
        <span>গেম সেশন</span>
      </div>
      <div className="stat">
        <b>{total}</b>
        <span>Olympiad স্কোর</span>
      </div>
    </div>
  );
}
