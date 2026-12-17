"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { questions, levelCounts, levelNames, type Question } from "@/data/quiz";
import { readProgress, updateProgress, type Progress } from "@/lib/storage";

type TutorMood = "greeting" | "asking" | "thinking" | "happy" | "encouraging" | "celebrating";

const MOOD_META: Record<TutorMood, { badge: string; label: string; glow: string }> = {
  greeting: { badge: "👋 স্বাগতম!", label: "উস্তাদ নূর · প্রস্তুত", glow: "#10b981" },
  asking: { badge: "🎙️ পুরো প্রশ্ন পড়ে শোনাচ্ছেন", label: "উস্তাদ নূর · অফলাইন ভয়েস টিউটর", glow: "#087a55" },
  thinking: { badge: "✨ তোমার উত্তরের অপেক্ষায়", label: "উস্তাদ নূর · উৎসাহ দিচ্ছেন", glow: "#d99b16" },
  happy: { badge: "🌟 দারুণ উত্তর!", label: "উস্তাদ নূর · আনন্দিত", glow: "#059669" },
  encouraging: { badge: "💡 তুমি পারবে!", label: "উস্তাদ নূর · অনুপ্রেরণা", glow: "#ea580c" },
  celebrating: { badge: "🏆 মাশাআল্লাহ!", label: "উস্তাদ নূর · অভিনন্দন", glow: "#d97706" },
};

const CUSTOM_VOICE_STORAGE_KEY = "quran_olympiad_custom_voices_v1";

function loadCustomVoices(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(CUSTOM_VOICE_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveCustomVoices(map: Record<string, string>) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CUSTOM_VOICE_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export default function OlympiadQuiz() {
  const [progress, setProgress] = useState<Progress | null>(null);
  const [level, setLevel] = useState(1);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [score, setScore] = useState(0);
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [voice, setVoice] = useState(true);
  const [voiceStatus, setVoiceStatus] = useState<string>("📴 সম্পূর্ণ অফলাইন মোড");
  const [showHint, setShowHint] = useState(false);
  const [showInspireClue, setShowInspireClue] = useState(false);

  // Custom voice recordings (key: "greeting" or "q-<id>")
  const [customVoices, setCustomVoices] = useState<Record<string, string>>({});
  const [showVoiceStudio, setShowVoiceStudio] = useState(false);
  const [recordingKey, setRecordingKey] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  // Animated Tutor states
  const [mood, setMood] = useState<TutorMood>("greeting");
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [typedText, setTypedText] = useState("");
  const [fullSpeechText, setFullSpeechText] = useState(
    "আসসালামু আলাইকুম প্রিয় বন্ধু, আমি তোমার ওস্তাদ নূর। নিচের যেকোনো একটি ধাপ বেছে নাও—অফলাইনেই আমি তোমাকে পুরো প্রশ্ন পড়ে শোনাব!"
  );

  const typingTimerRef = useRef<number | null>(null);
  const nudgeTimerRef = useRef<number | null>(null);
  const speechSessionRef = useRef<number>(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    setProgress(readProgress());
    setCustomVoices(loadCustomVoices());
  }, []);

  const availableLevels = useMemo(
    () => Array.from(new Set(questions.map((q) => q.level))).sort((a, b) => a - b),
    []
  );
  const levelQuestions = useMemo(() => questions.filter((q) => q.level === level), [level]);
  const round: Question[] = levelQuestions.slice(0, Math.min(5, levelQuestions.length));
  const current = round[questionIndex];

  const stopAllAudio = useCallback(() => {
    if (audioRef.current) {
      try {
        audioRef.current.pause();
        audioRef.current.src = "";
      } catch {
        // Ignore
      }
      audioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }, []);

  // 100% local/offline device speech synthesis
  const speakOfflineDeviceVoice = useCallback((segments: string[], sessionId: number) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setIsSpeaking(false);
      setVoiceStatus("📴 অফলাইন টেক্সট মোড (ডিভাইস TTS নেই)");
      return;
    }

    const voices = window.speechSynthesis.getVoices();
    const bnVoice =
      voices.find((v) => v.lang.toLowerCase() === "bn-bd") ||
      voices.find((v) => v.lang.toLowerCase().startsWith("bn")) ||
      voices.find((v) => v.name.toLowerCase().includes("bengali") || v.name.toLowerCase().includes("bangla"));

    let partIndex = 0;
    const speakNext = () => {
      if (speechSessionRef.current !== sessionId) return;
      if (partIndex >= segments.length) {
        setIsSpeaking(false);
        setVoiceStatus(bnVoice ? `📴 অফলাইন বাংলা ভয়েস (${bnVoice.name})` : "📴 অফলাইন ডিভাইস ভয়েস প্রস্তুত");
        setMood((m) => (m === "asking" ? "thinking" : m));
        return;
      }
      try {
        const u = new SpeechSynthesisUtterance(segments[partIndex]);
        if (bnVoice) {
          u.voice = bnVoice;
          u.lang = bnVoice.lang;
        } else {
          u.lang = "bn-BD";
        }
        u.rate = 0.92;
        u.onstart = () => {
          if (speechSessionRef.current === sessionId) {
            setIsSpeaking(true);
            setVoiceStatus("🔊 অফলাইন ভয়েস কথা বলছেন...");
          }
        };
        u.onend = () => {
          partIndex += 1;
          speakNext();
        };
        u.onerror = () => {
          partIndex += 1;
          speakNext();
        };
        window.speechSynthesis.speak(u);
      } catch {
        partIndex += 1;
        speakNext();
      }
    };

    window.setTimeout(() => {
      if (speechSessionRef.current === sessionId) {
        speakNext();
      }
    }, 40);
  }, []);

  // Speaks custom recorded/uploaded voice first (100% offline), otherwise local device TTS
  const speakSegments = useCallback(
    async (segments: string[], nextMood?: TutorMood, customKey?: string) => {
      const cleanSegments = segments.map((s) => s.trim()).filter(Boolean);
      const combinedText = cleanSegments.join(" ");

      if (nextMood) setMood(nextMood);
      setFullSpeechText(combinedText);

      // Typewriter animation
      if (typingTimerRef.current) window.clearInterval(typingTimerRef.current);
      setTypedText("");
      let idx = 0;
      typingTimerRef.current = window.setInterval(() => {
        idx += 2;
        setTypedText(combinedText.slice(0, idx));
        if (idx >= combinedText.length && typingTimerRef.current) {
          window.clearInterval(typingTimerRef.current);
        }
      }, 28);

      speechSessionRef.current += 1;
      const sessionId = speechSessionRef.current;
      stopAllAudio();

      if (!voice || typeof window === "undefined") {
        setIsSpeaking(false);
        return;
      }

      // Priority 1: User's own recorded or uploaded voice saved locally on device
      const customAudioUrl = customKey ? customVoices[customKey] : undefined;
      if (customAudioUrl) {
        try {
          const audio = new Audio(customAudioUrl);
          audioRef.current = audio;
          audio.onplay = () => {
            if (speechSessionRef.current === sessionId) {
              setIsSpeaking(true);
              setVoiceStatus("🎙️ আপনার নিজের অফলাইন কণ্ঠ চলছে...");
            }
          };
          audio.onended = () => {
            if (speechSessionRef.current === sessionId) {
              setIsSpeaking(false);
              setVoiceStatus("🎙️ আপনার নিজের অফলাইন কণ্ঠ সক্রিয়");
              setMood((m) => (m === "asking" ? "thinking" : m));
            }
          };
          await audio.play();
          return;
        } catch {
          // Fall back to local device speechSynthesis
        }
      }

      // Priority 2: Local offline device TTS
      speakOfflineDeviceVoice(cleanSegments, sessionId);
    },
    [voice, customVoices, stopAllAudio, speakOfflineDeviceVoice]
  );

  // Upload custom audio file (MP3, WAV, M4A, OGG) for greeting or current question
  function handleUploadVoice(key: string, file: File | null) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      const updated = { ...customVoices, [key]: dataUrl };
      setCustomVoices(updated);
      saveCustomVoices(updated);
      setVoiceStatus("✅ আপনার নিজের কণ্ঠ অফলাইনে সংরক্ষিত!");
    };
    reader.readAsDataURL(file);
  }

  // Record directly with microphone in the browser/WebView
  async function startRecording(key: string) {
    if (recordingKey) {
      mediaRecorderRef.current?.stop();
      setRecordingKey(null);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      recordedChunksRef.current = [];
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) recordedChunksRef.current.push(e.data);
      };
      mr.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: "audio/webm" });
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = String(reader.result || "");
          const updated = { ...customVoices, [key]: dataUrl };
          setCustomVoices(updated);
          saveCustomVoices(updated);
          setVoiceStatus("✅ রেকর্ড করা আপনার কণ্ঠ অফলাইনে সংরক্ষিত!");
        };
        reader.readAsDataURL(blob);
        stream.getTracks().forEach((t) => t.stop());
      };
      mr.start();
      mediaRecorderRef.current = mr;
      setRecordingKey(key);
      setVoiceStatus("🔴 রেকর্ড হচ্ছে... শেষ করতে আবার ক্লিক করুন");
    } catch {
      setVoiceStatus("⚠️ মাইক্রোফোন অনুমতি পাওয়া যায়নি");
    }
  }

  function removeCustomVoice(key: string) {
    const updated = { ...customVoices };
    delete updated[key];
    setCustomVoices(updated);
    saveCustomVoices(updated);
    setVoiceStatus("কণ্ঠটি মুছে ফেলা হয়েছে (অফলাইন ডিভাইস ভয়েস চালু)");
  }

  // Initial welcome text
  useEffect(() => {
    setTypedText(fullSpeechText);
    return () => {
      if (typingTimerRef.current) window.clearInterval(typingTimerRef.current);
      if (nudgeTimerRef.current) window.clearTimeout(nudgeTimerRef.current);
      stopAllAudio();
    };
  }, [stopAllAudio]);

  // Automatically ask the ENTIRE question + inspiring call-to-action when a question loads
  useEffect(() => {
    if (nudgeTimerRef.current) window.clearTimeout(nudgeTimerRef.current);

    if (started && !finished && current && selected === null) {
      speakSegments(
        [
          current.tutorIntro,
          `${current.surahName} থেকে প্রশ্ন:`,
          current.question,
          current.inspireLine,
        ],
        "asking",
        `q-${current.id}`
      );

      nudgeTimerRef.current = window.setTimeout(() => {
        setShowInspireClue(true);
        speakSegments([current.followUpNudge], "thinking");
      }, 18000);
    }

    return () => {
      if (nudgeTimerRef.current) window.clearTimeout(nudgeTimerRef.current);
    };
  }, [started, finished, questionIndex, current, selected, speakSegments]);

  function start(n: number) {
    setLevel(n);
    setQuestionIndex(0);
    setSelected(null);
    setAttempts(0);
    setScore(0);
    setFinished(false);
    setShowHint(false);
    setShowInspireClue(false);
    setStarted(true);
  }

  function choose(n: number) {
    if (selected !== null || !current) return;
    if (nudgeTimerRef.current) window.clearTimeout(nudgeTimerRef.current);
    setSelected(n);

    if (n === current.answer) {
      setScore((s) => s + 1);
      speakSegments(
        [
          "মাশাআল্লাহ! দারুণ বলেছো! তোমার উত্তরটি একদম সঠিক হয়েছে!",
          current.explanation,
          "চলো, পরের প্রশ্নে যাই!",
        ],
        "happy"
      );
    } else {
      setAttempts((a) => a + 1);
      speakSegments(
        [
          "কোনো সমস্যা নেই প্রিয় বন্ধু! চেষ্টা করাই সবচেয়ে বড় সাফল্য।",
          "তুমি একটু ভেবে আবার চেষ্টা করো—আমি নিশ্চিত এবার তুমি পারবে!",
        ],
        "encouraging"
      );
    }
  }

  function retry() {
    setSelected(null);
    setShowHint(true);
    setShowInspireClue(true);
    speakSegments(
      [
        "চলো, আরেকবার চেষ্টা করি!",
        `প্রশ্নটি ছিল: ${current.question}`,
        `তোমার জন্য ছোট্ট সাহায্য: ${current.inspireLine}`,
      ],
      "thinking",
      `q-${current.id}`
    );
  }

  function next() {
    if (questionIndex + 1 >= round.length) {
      setFinished(true);
      const earnedXp = score * 25;
      const updated = updateProgress((p) => ({
        ...p,
        xp: p.xp + earnedXp,
        gamesPlayed: p.gamesPlayed + 1,
        levelScores: { ...p.levelScores, [String(level)]: Math.max(p.levelScores[String(level)] || 0, score) },
        bestScores: { ...p.bestScores, [String(level)]: Math.max(p.bestScores[String(level)] || 0, score) },
      }));
      setProgress(updated);
      speakSegments(
        [
          `আলহামদুলিল্লাহ! তুমি দারুণ খেলেছো!`,
          `এই ধাপে ${round.length}টি প্রশ্নের মধ্যে ${score}টি সঠিক উত্তর দিয়েছো এবং ${earnedXp} এক্সপি জিতে নিয়েছো!`,
        ],
        "celebrating"
      );
    } else {
      setQuestionIndex((i) => i + 1);
      setSelected(null);
      setAttempts(0);
      setShowHint(false);
      setShowInspireClue(false);
    }
  }

  if (!progress) return <p>লোড হচ্ছে…</p>;

  const moodInfo = MOOD_META[mood];

  return (
    <div className="stack">
      {/* Animated Bangla Question-Asking & Inspiring Tutor Stage */}
      <section className={`tutor-stage mood-${mood} ${isSpeaking ? "is-speaking" : ""}`}>
        <div className="tutor-stage-bg" aria-hidden="true">
          <span className="sparkle s1">✦</span>
          <span className="sparkle s2">✧</span>
          <span className="sparkle s3">🌙</span>
        </div>

        <div className="tutor-character-wrap">
          <div className="tutor-aura" style={{ borderColor: moodInfo.glow }} />
          <svg
            className="tutor-svg"
            viewBox="0 0 140 140"
            width="118"
            height="118"
            role="img"
            aria-label="উস্তাদ নূর — অ্যানিমেটেড বাংলা কুরআন শিক্ষক"
          >
            <circle cx="70" cy="70" r="62" fill="#e6f7ef" stroke="#8fd8b4" strokeWidth="2.5" />
            <path d="M32 128 C34 100, 106 100, 108 128 Z" fill="#087a55" />
            <path d="M56 104 L70 124 L84 104 Z" fill="#ffffff" />
            <rect x="62" y="88" width="16" height="16" rx="6" fill="#f6c79c" />
            <circle cx="70" cy="64" r="28" fill="#fbd3ad" />
            <path d="M43 56 C43 34, 97 34, 97 56 Z" fill="#ffffff" stroke="#087a55" strokeWidth="2.5" />
            <path d="M44 53 Q70 48 96 53" fill="none" stroke="#d99b16" strokeWidth="2.5" />
            <circle cx="41" cy="65" r="5" fill="#f3be90" />
            <circle cx="99" cy="65" r="5" fill="#f3be90" />
            <g className="tutor-eyes">
              <circle cx="59" cy="63" r="3.4" fill="#15261e" />
              <circle cx="81" cy="63" r="3.4" fill="#15261e" />
              <circle cx="60" cy="62" r="1.1" fill="#ffffff" />
              <circle cx="82" cy="62" r="1.1" fill="#ffffff" />
            </g>
            <path d="M53 56 Q59 53 65 56" fill="none" stroke="#3b2f2f" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M75 56 Q81 53 87 56" fill="none" stroke="#3b2f2f" strokeWidth="2.2" strokeLinecap="round" />
            <ellipse cx="52" cy="70" rx="4.5" ry="2.6" fill="#f59e8b" opacity="0.55" />
            <ellipse cx="88" cy="70" rx="4.5" ry="2.6" fill="#f59e8b" opacity="0.55" />
            {isSpeaking ? (
              <ellipse className="tutor-mouth-talking" cx="70" cy="76" rx="6.5" ry="5.5" fill="#9f2d2d" />
            ) : mood === "happy" || mood === "celebrating" ? (
              <path d="M60 73 Q70 84 80 73" fill="none" stroke="#15261e" strokeWidth="2.8" strokeLinecap="round" />
            ) : (
              <path d="M62 75 Q70 80 78 75" fill="none" stroke="#15261e" strokeWidth="2.5" strokeLinecap="round" />
            )}
            <g className="tutor-hand">
              <circle cx="112" cy="96" r="9" fill="#fbd3ad" stroke="#e2ad7e" strokeWidth="1.5" />
              <text x="106" y="100" fontSize="12">☝️</text>
            </g>
          </svg>
          <span className="tutor-status-pill">{moodInfo.badge}</span>
        </div>

        <div className="tutor-dialogue-box">
          <div className="tutor-dialogue-top">
            <div>
              <span className="tutor-name-tag">{moodInfo.label}</span>
              <span style={{ marginLeft: 8, fontSize: 12, color: "#087a55", fontWeight: 700 }}>
                · {voiceStatus}
              </span>
            </div>
            <div className="tutor-controls">
              {isSpeaking && (
                <span className="sound-wave" aria-label="কথা বলছেন">
                  <i /><i /><i /><i />
                </span>
              )}
              <button
                type="button"
                className="tutor-mini-btn"
                onClick={() => {
                  if (started && !finished && current && selected === null) {
                    speakSegments(
                      [`${current.surahName} থেকে প্রশ্ন:`, current.question, current.inspireLine],
                      "asking",
                      `q-${current.id}`
                    );
                  } else {
                    speakSegments(["আসসালামু আলাইকুম প্রিয় বন্ধু, আমি তোমার ওস্তাদ নূর।"], "greeting", "greeting");
                  }
                }}
              >
                🔊 কণ্ঠে শুনুন
              </button>
              <button
                type="button"
                className="tutor-mini-btn"
                style={{ background: showVoiceStudio ? "#d97706" : undefined, color: showVoiceStudio ? "#fff" : undefined }}
                onClick={() => setShowVoiceStudio((v) => !v)}
              >
                🎙️ নিজের কণ্ঠ যোগ করুন
              </button>
              <label className="voice-toggle">
                <input
                  type="checkbox"
                  checked={voice}
                  onChange={(e) => {
                    const enabled = e.target.checked;
                    setVoice(enabled);
                    if (!enabled) {
                      stopAllAudio();
                      setIsSpeaking(false);
                    }
                  }}
                />{" "}
                ভয়েস
              </label>
            </div>
          </div>

          <div className="tutor-speech-bubble">
            <p className="tutor-speech-text">
              {typedText || fullSpeechText}
              <span className="typing-cursor">|</span>
            </p>
          </div>

          {/* Offline Voice Studio Panel: Record or Upload Your Own Voice */}
          {showVoiceStudio && (
            <div
              style={{
                marginTop: 12,
                padding: 14,
                borderRadius: 14,
                background: "#ffffff",
                border: "1px solid #ccebd9",
                display: "grid",
                gap: 10,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                <b style={{ color: "#087a55" }}>🎙️ অফলাইন ভয়েস স্টুডিও (কোনো ইন্টারনেট বা সার্ভার ছাড়াই চলে)</b>
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, fontSize: 13 }}>
                <span><b>১. শুভেচ্ছা বার্তা:</b> "আসসালামু আলাইকুম প্রিয় বন্ধু, আমি তোমার ওস্তাদ নূর।"</span>
                <button
                  type="button"
                  className="tutor-mini-btn"
                  onClick={() => startRecording("greeting")}
                >
                  {recordingKey === "greeting" ? "⏹️ রেকর্ডিং থামান" : "🔴 রেকর্ড করুন"}
                </button>
                <label className="tutor-mini-btn" style={{ cursor: "pointer" }}>
                  📁 অডিও আপলোড
                  <input
                    type="file"
                    accept="audio/*"
                    style={{ display: "none" }}
                    onChange={(e) => handleUploadVoice("greeting", e.target.files?.[0] || null)}
                  />
                </label>
                {customVoices["greeting"] && (
                  <>
                    <button
                      type="button"
                      className="tutor-mini-btn"
                      onClick={() => speakSegments(["আসসালামু আলাইকুম প্রিয় বন্ধু, আমি তোমার ওস্তাদ নূর।"], "greeting", "greeting")}
                    >
                      ▶️ শুনুন
                    </button>
                    <button
                      type="button"
                      className="tutor-mini-btn"
                      onClick={() => removeCustomVoice("greeting")}
                    >
                      🗑️ মুছুন
                    </button>
                  </>
                )}
              </div>

              {current && (
                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, fontSize: 13 }}>
                  <span><b>২. বর্তমান প্রশ্ন ({current.surahName}):</b> নিজের কণ্ঠে রেকর্ড বা আপলোড করুন</span>
                  <button
                    type="button"
                    className="tutor-mini-btn"
                    onClick={() => startRecording(`q-${current.id}`)}
                  >
                    {recordingKey === `q-${current.id}` ? "⏹️ রেকর্ডিং থামান" : "🔴 রেকর্ড করুন"}
                  </button>
                  <label className="tutor-mini-btn" style={{ cursor: "pointer" }}>
                    📁 অডিও আপলোড
                    <input
                      type="file"
                      accept="audio/*"
                      style={{ display: "none" }}
                      onChange={(e) => handleUploadVoice(`q-${current.id}`, e.target.files?.[0] || null)}
                    />
                  </label>
                  {customVoices[`q-${current.id}`] && (
                    <button
                      type="button"
                      className="tutor-mini-btn"
                      onClick={() => removeCustomVoice(`q-${current.id}`)}
                    >
                      🗑️ মুছুন
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {!started ? (
        <div className="level-grid">
          {levelCounts.map((count, i) => {
            const n = i + 1;
            const available = availableLevels.includes(n);
            const best = progress.bestScores[String(n)];
            return (
              <button
                type="button"
                key={n}
                className={`level-card level-button ${available ? "" : "locked"}`}
                disabled={!available}
                onClick={() => start(n)}
              >
                <div className="surah-top">
                  <span className="level-no">অলিম্পিয়াড ধাপ {n}</span>
                  <span style={{ fontSize: 22 }}>{["🌱", "🔤", "💎", "📜", "👑"][i]}</span>
                </div>
                <h3>{levelNames[i]}</h3>
                <p>{count}টি বাংলা প্রশ্নোত্তর · প্রতিটি সঠিক উত্তরে +২৫ XP</p>
                <span className="tag success">
                  {best !== undefined ? `✅ সেরা স্কোর: ${best}/${count}` : "🎙️ উস্তাদ নূরের সাথে শুরু করো →"}
                </span>
              </button>
            );
          })}
        </div>
      ) : finished ? (
        <section className="panel result-panel animate-pop">
          <div className="result-star">🏆</div>
          <div className="eyebrow green">ধাপ {level} সম্পন্ন · +{score * 25} XP অর্জিত</div>
          <h2>মাশাআল্লাহ! তুমি দারুণ খেলেছো!</h2>
          <div className="score-big">{score}/{round.length}</div>
          <p className="muted">সঠিক উত্তরের হার: {Math.round((score / round.length) * 100)}%</p>
          <div className="button-row">
            <button className="button primary" onClick={() => start(level)}>🔄 আবার খেলুন</button>
            {level < levelCounts.length && (
              <button className="button primary" onClick={() => start(level + 1)}>
                পরের ধাপে যান (ধাপ {level + 1}) →
              </button>
            )}
            <button
              className="button outline"
              onClick={() => {
                setStarted(false);
                setFinished(false);
                speakSegments(["আবার স্বাগতম! নিচ থেকে নতুন আরেকটি ধাপ বেছে নাও!"], "greeting", "greeting");
              }}
            >
              সব ধাপ দেখুন
            </button>
          </div>
        </section>
      ) : current ? (
        <section className="panel quiz-panel animate-slide-up" key={`${level}-${questionIndex}`}>
          <div className="quiz-meta">
            <span>ধাপ {level} · প্রশ্ন {questionIndex + 1}/{round.length} · <b>{current.surahName}</b></span>
            <span>⭐ অর্জিত পয়েন্ট: {score}</span>
          </div>
          <div className="progress-track">
            <span style={{ width: `${((questionIndex + 1) / round.length) * 100}%` }} />
          </div>

          <div className="question-ask-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
              <span className="question-badge">উস্তাদ নূরের প্রশ্ন #{questionIndex + 1}</span>
              {selected === null && (
                <button
                  type="button"
                  className="tutor-mini-btn"
                  onClick={() => {
                    setShowInspireClue(true);
                    speakSegments([current.inspireLine, current.followUpNudge], "thinking");
                  }}
                >
                  ✨ উস্তাদের অনুপ্রেরণা ও ক্লু নিন
                </button>
              )}
            </div>

            <div className="quiz-question">{current.question}</div>

            {selected === null && (
              <p
                style={{
                  margin: "12px 0 0",
                  padding: "10px 14px",
                  borderRadius: 12,
                  background: showInspireClue ? "#fff8e6" : "#eef9f3",
                  border: showInspireClue ? "1px solid #f5d076" : "1px solid #ccebd9",
                  color: "#1e3a2f",
                  fontSize: 14,
                  fontWeight: 600,
                }}
              >
                💬 <b>উস্তাদ নূর:</b> {showInspireClue ? `${current.inspireLine} ${current.followUpNudge}` : current.inspireLine}
              </p>
            )}
          </div>

          <div className="option-list">
            {current.options.map((option, n) => (
              <button
                key={option}
                type="button"
                disabled={selected !== null}
                className={`option animate-option ${selected === n ? "selected" : ""} ${selected !== null && n === current.answer ? "correct" : ""} ${selected === n && n !== current.answer ? "wrong" : ""}`}
                style={{ animationDelay: `${n * 70}ms` }}
                onClick={() => choose(n)}
              >
                <span className="opt-letter">{["ক", "খ", "গ", "ঘ"][n]}</span>
                <span>{option}</span>
              </button>
            ))}
          </div>

          {selected !== null && selected === current.answer && (
            <div className="feedback good-feedback animate-pop">
              <b>🎉 মাশাআল্লাহ! একদম সঠিক উত্তর! (+২৫ XP)</b>
              <p>{current.explanation}</p>
              <button className="button primary" onClick={next}>
                {questionIndex === round.length - 1 ? "🏆 চূড়ান্ত ফলাফল দেখুন" : "পরের প্রশ্ন →"}
              </button>
            </div>
          )}

          {selected !== null && selected !== current.answer && (
            <div className="feedback animate-pop">
              <b>🌱 চিন্তা নেই প্রিয় শিক্ষার্থী, ভুল থেকেই আমরা শিখি!</b>
              {showHint && <p style={{ marginTop: 6 }}><b>💡 উস্তাদের ইঙ্গিত:</b> {current.explanation}</p>}
              <div className="button-row" style={{ marginTop: 10 }}>
                <button
                  className="button outline"
                  onClick={() => {
                    setShowHint(true);
                    speakSegments([`এই নাও সহজ ইঙ্গিত:`, current.explanation], "encouraging");
                  }}
                >
                  💡 ইঙ্গিত দেখুন
                </button>
                <button className="button primary" onClick={retry}>🔄 আবার চেষ্টা করুন</button>
              </div>
              {attempts >= 2 && (
                <button
                  className="button outline"
                  style={{ marginTop: 8 }}
                  onClick={() => {
                    setSelected(current.answer);
                    speakSegments([`সঠিক উত্তরটি হলো: ${current.options[current.answer]}।`, current.explanation], "encouraging");
                  }}
                >
                  ✅ সঠিক উত্তর দেখুন
                </button>
              )}
            </div>
          )}

          <div className="button-row" style={{ marginTop: 6 }}>
            <button
              className="button outline"
              onClick={() =>
                speakSegments([`${current.surahName} থেকে প্রশ্ন:`, current.question, current.inspireLine], "asking", `q-${current.id}`)
              }
            >
              🔁 পুরো প্রশ্নটি আবার শুনুন
            </button>
            <button
              className="button outline"
              onClick={() => {
                setStarted(false);
                setSelected(null);
                speakSegments(["ঠিক আছে! তুমি অন্য যেকোনো ধাপ বেছে নিতে পারো।"], "greeting", "greeting");
              }}
            >
              ← ধাপ পরিবর্তনের তালিকা
            </button>
          </div>
        </section>
      ) : null}
    </div>
  );
}
