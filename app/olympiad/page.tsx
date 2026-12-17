import OlympiadQuiz from "@/components/olympiad-quiz";

export default function Olympiad() {
  return (
    <div className="stack">
      <div>
        <div className="eyebrow green">ANIMATED BANGLA QURAN TUTOR · অ্যানিমেটেড বাংলা শিক্ষক</div>
        <h1>উস্তাদ নূরের সাথে কুরআন অলিম্পিয়াড প্রশ্নোত্তর</h1>
        <p className="muted">
          অ্যানিমেটেড বাংলা শিক্ষকের কণ্ঠে প্রশ্ন শোনো, ইঙ্গিত নাও এবং ১১টি সূরার অলিম্পিয়াড চ্যালেঞ্জ জয় করো!
        </p>
      </div>
      <OlympiadQuiz />
    </div>
  );
}
