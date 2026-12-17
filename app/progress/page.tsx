"use client";
import { useEffect, useState } from "react";
import { readProgress, getExplorerRank, type Progress } from "@/lib/storage";
import { surahs } from "@/data/surahs";

const BADGE_LIST = [
  { id: "first_scroll", icon: "📜", title: "First Scroll", desc: "১টি সূরা সম্পন্ন করেছ" },
  { id: "five_scrolls", icon: "🌟", title: "Five Scrolls", desc: "৫টি সূরা সম্পন্ন করেছ" },
  { id: "all_eleven", icon: "👑", title: "11 Scrolls Master", desc: "সব ১১টি সূরা সম্পন্ন করেছ" },
  { id: "game_explorer", icon: "🎮", title: "Arena Explorer", desc: "Word Arena গেম খেলেছ" },
  { id: "arena_champion", icon: "⚡", title: "Arena Champion", desc: "৫+ গেম রাউন্ড খেলেছ" },
  { id: "olympiad_star", icon: "🏆", title: "Olympiad Star", desc: "অলিম্পিয়াড স্টেজে পূর্ণ নম্বর পেয়েছ" },
  { id: "xp_master", icon: "💎", title: "500 XP Legend", desc: "৫০০+ XP অর্জন করেছ" },
];

export default function ProgressPage() {
  const [p, setP] = useState<Progress | null>(null);
  useEffect(() => setP(readProgress()), []);
  if (!p) return <p>লোড হচ্ছে…</p>;

  const rank = getExplorerRank(p.xp);

  return (
    <div className="stack">
      <div>
        <div className="eyebrow green">TROPHY ROOM</div>
        <h1>ট্রফি রুম ও আমার অগ্রগতি</h1>
        <p className="muted">বর্তমান র‍্যাংক: {rank.icon} <b>{rank.titleEn}</b> ({rank.titleBn})</p>
      </div>

      <div className="stats">
        <div className="stat"><b>{p.xp} XP</b><span>মোট অভিজ্ঞতা পয়েন্ট</span></div>
        <div className="stat"><b>{p.completedSurahs.length}/11</b><span>অর্জিত স্ক্রল</span></div>
        <div className="stat"><b>{p.gamesPlayed}</b><span>গেম সেশন</span></div>
        <div className="stat"><b>{p.badges.length}/{BADGE_LIST.length}</b><span>অর্জিত ব্যাজ</span></div>
      </div>

      <div className="panel">
        <h2>🏅 অর্জনকৃত ব্যাজসমূহ (Unlocked Badges)</h2>
        <div className="card-grid">
          {BADGE_LIST.map((b) => {
            const unlocked = p.badges.includes(b.id);
            return (
              <div
                key={b.id}
                className="stat"
                style={{
                  opacity: unlocked ? 1 : 0.45,
                  border: unlocked ? "1px solid #40a86c" : "1px solid var(--line)",
                  background: unlocked ? "#eefaf3" : "#f7faf8",
                }}
              >
                <span style={{ fontSize: 28 }}>{b.icon}</span>
                <b style={{ fontSize: 16 }}>{b.title}</b>
                <span>{b.desc}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="panel">
        <h2>📜 ১১টি সূরার অগ্রগতি</h2>
        {surahs.map((s) => (
          <div className="progress-row" key={s.id}>
            <span>{s.emoji} {s.nameBangla} ({s.nameEnglish})</span>
            <span className={p.completedSurahs.includes(s.id) ? "tag success" : "tag"}>
              {p.completedSurahs.includes(s.id) ? "✅ সম্পন্ন" : "চলমান"}
            </span>
          </div>
        ))}
      </div>

      <button
        className="button danger"
        onClick={() => {
          if (confirm("সব অগ্রগতি মুছে ফেলতে চান?")) {
            localStorage.removeItem("quran-olympiad-quest-v2");
            location.reload();
          }
        }}
      >
        সব অগ্রগতি রিসেট
      </button>
    </div>
  );
}
