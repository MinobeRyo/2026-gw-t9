import type { Metadata, Viewport } from "next";
import { ConditionsProvider } from "@/components/ConditionsContext";
import "./globals.css";

export const metadata: Metadata = { title: "今夜プラン（仮）" };
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Klee+One:wght@400;600&family=Shippori+Mincho:wght@500;700&display=swap" rel="stylesheet" />
      </head>
      <body>
        <ConditionsProvider>{children}</ConditionsProvider>
      </body>
    </html>
  );
}
