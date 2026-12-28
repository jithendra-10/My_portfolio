import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { Anybody, Familjen_Grotesk } from "next/font/google";
import { Footer, Header } from "@/components/chrome";
import { Curtain } from "@/components/curtain";
import { Opening } from "@/components/opening";
import { shareCard, siteUrl } from "@/lib/site";
import { introScript } from "@/lib/intro";
import { themeScript } from "@/lib/theme-script";
import "./globals.css";

const anybody = Anybody({ subsets: ["latin"], axes: ["wdth"], variable: "--font-anybody" });
const familjen = Familjen_Grotesk({ subsets: ["latin"], variable: "--font-familjen" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  openGraph: shareCard("home", "Jithendra Gudidha. I build AI that gets checked before it acts."),
  twitter: { card: "summary_large_image" },
  title: { default: "Jithendra Gudidha, AI engineer", template: "%s, Jithendra Gudidha" },
  description: "Jithendra Gudidha is an AI engineer in Hyderabad who builds AI that gets checked before it acts. Six projects, with a source for every number.",
};

export const viewport: Viewport = {
  themeColor: "#3d0c22",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${anybody.variable} ${familjen.variable}`}>
      <body>
        <script dangerouslySetInnerHTML={{ __html: `${themeScript};${introScript}` }} />
        <a href="#main" className="button absolute left-4 top-4 z-10 -translate-y-32 focus:translate-y-0">
          Skip to content
        </a>
        <Header />
        <main id="main">{children}</main>
        <Footer />
        <Curtain />
        <Opening />
        {/* Private visit counts, without cookies. Only on the live site. */}
        {process.env.VERCEL_ENV === "production" && <Analytics />}
      </body>
    </html>
  );
}
