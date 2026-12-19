import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Noto_Sans_Arabic } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const notoArabic = Noto_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-noto-arabic",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Arabic Sign Language Recognition | Real-Time AI Sign Detection",
  description:
    "Real-time Arabic Sign Language recognition using MediaPipe 21-point Hand Landmarker, MLP letter classification, and LSTM word sequence inference.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`dark ${inter.variable} ${notoArabic.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-[#060b16] text-slate-100">
        {children}
      </body>
    </html>
  );
}
