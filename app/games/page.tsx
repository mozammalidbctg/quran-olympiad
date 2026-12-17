"use client";

import { useMemo, useState } from "react";
import { surahs } from "@/data/surahs";
import { updateProgress } from "@/lib/storage";

export default function GamesPage() {
  const [selectedSurahId, setSelectedSurahId] = useState<number>(0);
  const [mode, setMode] = useState<"words" | "builder">("words");
  const [roundIdx, setRoundIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [builtWords, setBuiltWords] = useState<string[]>([]);

  const poolSurahs = useMemo(
    () => (selectedSurahId === 0 ? surahs : surahs.filter((s) => s.id === selectedSurahId)),
    [selectedSurahId]
  );

  const allWords = useMemo(() => {
    return poolSurahs.flatMap((s) =>
      s.ayahs.flatMap((a) =>
        a.words.map((w) => ({ ...w, surahName: s.nameEnglish, surahBn: s.nameBangla }))
      )
    );
  }, [poolSurahs]);

  const currentWord = allWords[roundIdx % Math.max(1, allWords.length)];

  const wordOptions = useMemo(() => {
    if (!currentWord) return [];
    const others = allWords
      .filter((w) => w.bangla !== currentWord.bangla)
      .slice(0, 3);
    const combined = [currentWord, ...others];
    return combined.sort((a, b) => a.transliteration.localeCompare(b.transliteration));
  }, [currentWord, allWords]);

  const allAyahs = useMemo(() => {
    return poolSurahs.flatMap((s) =>
      s.ayahs
        .filter((a) => a.words.length >= 2)
        .map((a) => ({ ...a, surahName: s.nameEnglish, surahBn: s.nameBangla }))
    );
  }, [poolSurahs]);

  const currentAyah = allAyahs[roundIdx % Math.max(1, allAyahs.length)];

  const scrambledWords = useMemo(() => {
    if (!currentAyah) return [];
    return [...currentAyah.words].reverse();
  }, [currentAyah]);

  function handleWordPick(bangla: string) {
    if (!currentWord || feedback) return;
    if (bangla === currentWord.bangla) {
      setScore((s) => s + 10);
      setFeedback(`🎉 মাশাআল্লাহ! ${currentWord.arabic} = "${currentWord.english}" / "${currentWord.bangla}" (+10 XP)`);
      updateProgress((p) => ({ ...p, xp: p.xp + 10, gamesPlayed: p.gamesPlayed + 1 }));
    } else {
      setFeedback(`💡 সঠিক উত্তর: "${currentWord.english}" (${currentWord.bangla})`);
    }
  }

  function handleBuilderTap(wordArabic: string) {
    if (!currentAyah || feedback) return;
    const nextBuilt = [...builtWords, wordArabic];
    setBuiltWords(nextBuilt);
    const target = currentAyah.words.map((w) => w.arabic);
    if (nextBuilt.length === target.length) {
      if (nextBuilt.join(" ") === target.join(" ")) {
        setScore((s) => s + 15);
        setFeedback(`🏆 দারুণ! আয়াতটি সঠিকভাবে সাজিয়েছ: ${currentAyah.bangla} (+15 XP)`);
        updateProgress((p) => ({ ...p, xp: p.xp + 15, gamesPlayed: p.gamesPlayed + 1 }));
      } else {
        setFeedback(`🌱 ক্রমটি ঠিক হয়নি! সঠিক ক্রম: ${target.join(" ")}`);
      }
    }
  }

  function nextRound() {
    setRoundIdx((r) => r + 1);
    setFeedback(null);
    setBuiltWords([]);
  }

  return (
    <div className="stack">
      <div className="section-head">
        <div>
          <div className="eyebrow green">INTERACTIVE TRAINING ARENA</div>
          <h1>শব্দ ও আয়াত গেমস (Word &amp; Ayah Arena)</h1>
          <p className="muted">আরবি শব্দের ইংরেজি ও বাংলা অর্থ মিলিয়ে এবং আয়াত সাজিয়ে XP জিতো!</p>
        </div>
        <div className="tag success" style={{ fontSize: 15, padding: "8px 14px" }}>
          ⭐ সেশন পয়েন্ট: {score}
        </div>
      </div>

      <div className="panel">
        <div className="button-row" style={{ justifyContent: "space-between", alignItems: "center" }}>
          <div className="button-row">
            <button
              className={`button ${mode === "words" ? "primary" : "outline"}`}
              onClick={() => { setMode("words"); setFeedback(null); setBuiltWords([]); }}
            >
              🔤 Word Meaning Matcher (শব্দার্থ)
            </button>
            <button
              className={`button ${mode === "builder" ? "primary" : "outline"}`}
              onClick={() => { setMode("builder"); setFeedback(null); setBuiltWords([]); }}
            >
              🧩 Ayah Word Builder (আয়াত সাজানো)
            </button>
          </div>

          <select
            value={selectedSurahId}
            onChange={(e) => { setSelectedSurahId(Number(e.target.value)); setRoundIdx(0); setFeedback(null); setBuiltWords([]); }}
            style={{ padding: "10px 14px", borderRadius: 10, border: "1px solid var(--line)" }}
          >
            <option value={0}>সব ১১টি সূরা (All 11 Surahs)</option>
            {surahs.map((s) => (
              <option key={s.id} value={s.id}>
                {s.emoji} {s.nameBangla} ({s.nameEnglish})
              </option>
            ))}
          </select>
        </div>

        {mode === "words" && currentWord && (
          <div style={{ textAlign: "center", padding: "20px 10px" }}>
            <span className="tag">{currentWord.surahBn} · {currentWord.surahName}</span>
            <div style={{ fontFamily: "'Noto Naskh Arabic', serif", fontSize: 54, margin: "18px 0 6px", color: "#087a55" }} dir="rtl">
              {currentWord.arabic}
            </div>
            <div className="muted" style={{ marginBottom: 20 }}>উচ্চারণ: <b>{currentWord.transliteration}</b></div>

            <div className="card-grid" style={{ maxWidth: 640, margin: "0 auto" }}>
              {wordOptions.map((opt, idx) => (
                <button
                  key={idx}
                  className="option"
                  onClick={() => handleWordPick(opt.bangla)}
                  style={{ textAlign: "center", padding: 16 }}
                >
                  <div style={{ fontWeight: 800, fontSize: 16 }}>{opt.bangla}</div>
                  <div className="muted small">{opt.english}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {mode === "builder" && currentAyah && (
          <div style={{ textAlign: "center", padding: "20px 10px" }}>
            <span className="tag">{currentAyah.surahBn} · আয়াত {currentAyah.number}</span>
            <p style={{ fontSize: 17, fontWeight: 700, marginTop: 14 }}>{currentAyah.bangla}</p>
            <p className="muted small">{currentAyah.english}</p>

            <div
              dir="rtl"
              style={{
                minHeight: 68,
                background: "#f2faf5",
                border: "2px dashed #75c49a",
                borderRadius: 14,
                padding: 14,
                margin: "16px auto",
                maxWidth: 640,
                fontFamily: "'Noto Naskh Arabic', serif",
                fontSize: 32,
                display: "flex",
                flexWrap: "wrap",
                gap: 10,
                justifyContent: "center",
              }}
            >
              {builtWords.length === 0 ? (
                <span className="muted" style={{ fontSize: 14, fontFamily: "inherit" }}>
                  নিচের আরবি শব্দগুলো ডান থেকে বামে সঠিক ক্রমে ক্লিক করো...
                </span>
              ) : (
                builtWords.map((w, i) => <span key={i} className="tag success" style={{ fontSize: 26 }}>{w}</span>)
              )}
            </div>

            <div dir="rtl" className="button-row" style={{ justifyContent: "center", marginTop: 12 }}>
              {scrambledWords.map((w, idx) => (
                <button
                  key={idx}
                  className="button outline"
                  disabled={builtWords.includes(w.arabic)}
                  onClick={() => handleBuilderTap(w.arabic)}
                  style={{ fontFamily: "'Noto Naskh Arabic', serif", fontSize: 28, padding: "10px 18px" }}
                >
                  {w.arabic}
                </button>
              ))}
            </div>
            {builtWords.length > 0 && !feedback && (
              <button className="button outline" style={{ marginTop: 12 }} onClick={() => setBuiltWords([])}>
                আবার সাজাও (Reset)
              </button>
            )}
          </div>
        )}

        {feedback && (
          <div className="feedback good-feedback" style={{ textAlign: "center" }}>
            <p style={{ fontSize: 16, fontWeight: 700, color: "#17251f" }}>{feedback}</p>
            <button className="button primary" onClick={nextRound}>পরের চ্যালেঞ্জ →</button>
          </div>
        )}
      </div>
    </div>
  );
}
