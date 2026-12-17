"use client";
import { useEffect, useState } from "react";
import { readProgress, updateProgress, type Progress } from "@/lib/storage";
import { surahs } from "@/data/surahs";

export default function Memorize() {
  const [p, setP] = useState<Progress | null>(null);
  useEffect(() => setP(readProgress()), []);
  if (!p) return <p>লোড হচ্ছে…</p>;

  return (
    <div className="stack">
      <div>
        <div className="eyebrow green">HIFZ TRACKER</div>
        <h1>মুখস্থ ও পুনরাবৃত্তি (Memorization Tracker)</h1>
        <p className="muted">যে সূরাগুলো মুখস্থ করেছ সেগুলোতে টিক দিয়ে নিজের অগ্রগতি সংরক্ষণ করো।</p>
      </div>
      <div className="panel">
        <h2>১১টি সূরার মুখস্থ তালিকা</h2>
        <div className="check-list">
          {surahs.map((s) => {
            const done = p.completedSurahs.includes(s.id);
            return (
              <label className="check-row" key={s.id}>
                <input
                  type="checkbox"
                  checked={done}
                  onChange={() =>
                    setP(
                      updateProgress((old) => ({
                        ...old,
                        xp: done ? Math.max(0, old.xp - 50) : old.xp + 50,
                        completedSurahs: done
                          ? old.completedSurahs.filter((x) => x !== s.id)
                          : [...old.completedSurahs, s.id],
                      }))
                    )
                  }
                />
                <span>
                  <b>{s.emoji} {s.nameBangla} ({s.nameEnglish})</b>
                  <small>সূরা #{s.quranNumber} · {s.ayahCount} আয়াত · {s.meaningBn}</small>
                </span>
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
}
