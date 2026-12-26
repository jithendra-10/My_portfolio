import type { NextConfig } from "next";

const config: NextConfig = {
  reactStrictMode: true,
  // The file was called CV until 26 December 2026.
  redirects: async () => [{ source: "/Jithendra-Gudidha-CV.pdf", destination: "/Jithendra-Gudidha-Resume.pdf", permanent: true }],
};

export default config;
