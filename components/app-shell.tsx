"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { BookOpen, Gamepad2, Brain, Trophy, ChartNoAxesCombined, Compass } from "lucide-react";
import { readProgress, getExplorerRank, type Progress } from "@/lib/storage";

const nav = [
  ["Quest Map", "/", Compass],
  ["১১টি সূরা", "/learn", BookOpen],
  ["Word Arena", "/games", Gamepad2],
  ["মুখস্থ", "/memorize", Brain],
  ["বাংলা টিউটর (Quiz)", "/olympiad", Trophy],
  ["Trophies", "/progress", ChartNoAxesCombined],
] as const;

const COMPANIONS: Record<string, { emoji: string; name: string }> = {
  falcon: { emoji: "🦅", name: "Falcon" },
  lantern: { emoji: "🏮", name: "Lantern" },
  camel: { emoji: "🐪", name: "Camel" },
  lion: { emoji: "🦁", name: "Lion" },
};

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [p, setP] = useState<Progress | null>(null);

  useEffect(() => {
    const sync = () => setP(readProgress());
    sync();
    window.addEventListener("quest-progress-updated", sync);
    return () => window.removeEventListener("quest-progress-updated", sync);
  }, []);

  const rank = getExplorerRank(p?.xp ?? 0);
  const comp = COMPANIONS[p?.companion ?? "falcon"] ?? COMPANIONS.falcon;

  return (
    <div className="min-h-screen">
      <header className="topbar">
        <Link href="/" className="brand">
          🌙 Quest of the 11 Light Scrolls
        </Link>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {p && (
            <>
              <span className="tag success" style={{ fontWeight: 800 }}>
                {comp.emoji} {rank.icon} {rank.titleEn}
              </span>
              <span className="tag" style={{ fontWeight: 800, background: "#fff3d9", color: "#9c6d12" }}>
                ⭐ {p.xp} XP
              </span>
            </>
          )}
        </div>
      </header>
      <div className="shell">
        <aside className="sidebar">
          {nav.map(([label, href, Icon]) => (
            <Link href={href} key={href} className="navlink">
              <Icon size={18} />
              {label}
            </Link>
          ))}
        </aside>
        <main className="content">{children}</main>
      </div>
      <footer className="footer">
        Quest of the 11 Light Scrolls · Quran Olympiad Explorer (Al-Fatihah &amp; Al-Fil to An-Nas)
      </footer>
    </div>
  );
}
