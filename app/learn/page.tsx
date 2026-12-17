import Link from "next/link";
import { surahs } from "@/data/surahs";

export default function Learn() {
  return (
    <div className="stack">
      <div>
        <div className="eyebrow green">11 LIGHT SCROLLS SYLLABUS</div>
        <h1>১১টি সূরার গল্প ও পাঠশালা</h1>
        <p className="muted">সূরা আল-ফাতিহা এবং সূরা আল-ফীল থেকে আন-নাস পর্যন্ত প্রতিটি সূরার গল্প, আয়াত ও শব্দার্থ।</p>
      </div>
      <div className="surah-grid">
        {surahs.map((s) => (
          <Link href={`/learn/${s.id}/`} className="surah-card" key={s.id}>
            <div className="surah-top">
              <span className="number">
                {s.emoji} {String(s.id).padStart(2, "0")} · #{s.quranNumber}
              </span>
              <span className="arabic-name" dir="rtl">{s.nameArabic}</span>
            </div>
            <h3>{s.nameBangla} ({s.nameEnglish})</h3>
            <p className="muted">{s.meaningBn} · {s.ayahCount} আয়াত · {s.revelationType}</p>
            <p>{s.storyBn.slice(0, 110)}...</p>
            <div className="tag-row">
              {s.themes.slice(0, 3).map((t) => (
                <span className="tag" key={t}>{t}</span>
              ))}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
