"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { surahs } from "@/data/surahs";
import { readProgress, updateProgress, getExplorerRank, type CompanionId, type Progress } from "@/lib/storage";
import { ProgressSummary } from "@/components/client-progress";

const COMPANIONS: { id: CompanionId; emoji: string; name: string; trait: string }[] = [
  { id: "falcon", emoji: "🦅", name: "Falcon Guide", trait: "Swift & Sharp" },
  { id: "lantern", emoji: "🏮", name: "Magic Lantern", trait: "Lights Every Ayah" },
  { id: "camel", emoji: "🐪", name: "Desert Camel", trait: "Steady Traveler" },
  { id: "lion", emoji: "🦁", name: "Brave Lion", trait: "Bold & Fearless" },
];

export default function Home() {
  const [p, setP] = useState<Progress | null>(null);

  useEffect(() => setP(readProgress()), []);

  function pickCompanion(id: CompanionId) {
    setP(updateProgress((old) => ({ ...old, companion: id })));
  }

  const rank = getExplorerRank(p?.xp ?? 0);

  return (
    <div className="stack">
      <section className="hero">
        <div className="eyebrow">QURAN OLYMPIAD ADVENTURE · ১১টি সূরার অভিযান</div>
        <h1>
          The Quest of the <br /> 11 Light Scrolls 🌙
        </h1>
        <p>
          সূরা আল-ফাতিহা এবং সূরা আল-ফীল থেকে আন-নাস পর্যন্ত ১১টি আলোকিত দ্বীপে ভ্রমণ করো, গল্প শোনো, আরবি-বাংলা-ইংরেজি শব্দ শেখো এবং অলিম্পিয়াড চ্যাম্পিয়ন হও!
        </p>
        <div className="button-row" style={{ marginTop: 14 }}>
          <Link className="button light" href="/learn/1/">
            🚀 অভিযান শুরু করো (Start Quest)
          </Link>
          <Link
            className="button outline"
            href="/games/"
            style={{ background: "rgba(255,255,255,0.14)", color: "#fff", borderColor: "rgba(255,255,255,0.35)" }}
          >
            🎮 Word Arena খেলো
          </Link>
        </div>
        <div className="hero-mark">اقرأ</div>
      </section>

      <section className="panel">
        <div className="section-head">
          <div>
            <h2>তোমার ভ্রমণসঙ্গী বেছে নাও (Choose Your Companion)</h2>
            <p className="muted">বর্তমান র‍্যাংক: {rank.icon} <b>{rank.titleEn}</b> ({rank.titleBn})</p>
          </div>
        </div>
        <div className="stats">
          {COMPANIONS.map((c) => {
            const active = (p?.companion ?? "falcon") === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => pickCompanion(c.id)}
                className="stat"
                style={{
                  border: active ? "2px solid #087a55" : "1px solid var(--line)",
                  background: active ? "#e8f6ef" : "#f7faf8",
                  textAlign: "left",
                }}
              >
                <span style={{ fontSize: 28 }}>{c.emoji}</span>
                <b style={{ fontSize: 15 }}>{c.name}</b>
                <span>{c.trait}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section>
        <div className="section-head" style={{ marginBottom: 12 }}>
          <div>
            <h2>🗺️ ১১টি আলোকিত দ্বীপের মানচিত্র (11 Surah Quest Map)</h2>
            <p className="muted">যেকোনো দ্বীপে ক্লিক করে গল্প, আয়াত এবং শব্দার্থ শেখো</p>
          </div>
        </div>
        <div className="surah-grid">
          {surahs.map((s) => {
            const done = p?.completedSurahs.includes(s.id);
            return (
              <Link
                href={`/learn/${s.id}/`}
                className="surah-card"
                key={s.id}
                style={done ? { borderColor: "#40a86c", background: "#f5fcf8" } : undefined}
              >
                <div className="surah-top">
                  <span className="number">
                    {s.emoji} দ্বীপ {s.id} · সূরা #{s.quranNumber}
                  </span>
                  <span className="arabic-name" dir="rtl">{s.nameArabic}</span>
                </div>
                <h3>
                  {s.nameBangla} ({s.nameEnglish})
                </h3>
                <p style={{ fontWeight: 700, color: "#087a55" }}>{s.islandTitleBn} · {s.islandTitle}</p>
                <p>{s.meaningBn} ({s.meaningEn}) · {s.ayahCount} আয়াত · {s.revelationType}</p>
                <div className="tag-row">
                  <span className={done ? "tag success" : "tag"}>
                    {done ? "✅ স্ক্রল অর্জিত (+50 XP)" : "🧭 অভিযানের জন্য প্রস্তুত"}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="panel">
        <div className="section-head">
          <div>
            <h2>তোমার অভিযানের অগ্রগতি (Quest Stats)</h2>
            <p className="muted">এই ব্রাউজারে স্বয়ংক্রিয়ভাবে সংরক্ষিত</p>
          </div>
        </div>
        <ProgressSummary />
      </section>
    </div>
  );
}
