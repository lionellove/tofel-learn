import type { Metadata } from "next";
import { Fraunces, Instrument_Sans, JetBrains_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  axes: ["opsz"],
});

const instrument = Instrument_Sans({
  variable: "--font-instrument",
  subsets: ["latin"],
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Tofel Train · 托福训练台",
  description: "个人托福备考工作台：阅读模考、写作批改、错题回顾",
};

const nav = [
  { href: "/", label: "总览" },
  { href: "/reading", label: "阅读" },
  { href: "/writing", label: "写作" },
  { href: "/history", label: "记录" },
  { href: "/import", label: "导入" },
];

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="zh-CN"
      className={`${fraunces.variable} ${instrument.variable} ${jetbrains.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">
        <header className="border-b border-line bg-surface/80 backdrop-blur sticky top-0 z-40">
          <div className="mx-auto max-w-6xl px-5 h-14 flex items-center justify-between">
            <Link href="/" className="flex items-baseline gap-2 group">
              <span className="font-display text-lg font-semibold tracking-tight text-pine-deep group-hover:text-pine transition-colors">
                Tofel Train
              </span>
              <span className="font-mono text-[10px] uppercase tracking-widest text-ink-soft hidden sm:inline">
                ibt practice desk
              </span>
            </Link>
            <nav className="flex items-center gap-1">
              {nav.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="px-3 py-1.5 rounded-md text-sm text-ink-soft hover:text-ink hover:bg-paper transition-colors"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
        </header>
        <main className="flex-1 mx-auto w-full max-w-6xl px-5 py-8">{children}</main>
        <footer className="border-t border-line py-4 text-center text-xs text-ink-soft font-mono">
          personal toefl trainer · data stays in your browser
        </footer>
      </body>
    </html>
  );
}
