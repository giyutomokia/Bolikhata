import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "BoliKhata — Voice-first digital ledger", description: "A simple, trusted voice-first khata for local merchants." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><head><link rel="manifest" href="/manifest.json"/><meta name="theme-color" content="#176b4a"/></head><body>{children}<script dangerouslySetInnerHTML={{__html: `if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));`}} /></body></html>;
}
