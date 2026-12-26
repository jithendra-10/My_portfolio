import type { Metadata } from "next";

/** The public address. Vercel sets it, and it follows a custom domain once one is added. */
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const siteUrl = host ? `https://${host}` : "http://localhost:3000";

export const RESUME_FILE = "/Jithendra-Gudidha-Resume.pdf";

/** What a pasted link shows. Pictures come from `npm run assets`. */
export const shareCard = (name: string, alt: string): Metadata["openGraph"] => ({
  type: "website",
  siteName: "Jithendra Gudidha",
  images: [{ url: `/share/${name}.png`, width: 1200, height: 630, alt }],
});
