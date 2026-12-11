import Link from "next/link";
import MoodSelector from "@/components/MoodSelector";

export default function Home() {
  return (
    <main className="screen">
      <header className="center">
        <h1>いま、どんな感じ？</h1>
        <p>ピンときた言葉を瓶へ</p>
      </header>
      <MoodSelector />
      <Link href="/area" className="button-main">この瓶で次へ</Link>
    </main>
  );
}
