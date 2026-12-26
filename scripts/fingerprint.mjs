import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

export const FINGERPRINT_FILE = "scripts/assets-made-from.txt";

/** Changes when the text behind the share pictures or the CV file changes. */
export const fingerprint = () => {
  const hash = createHash("sha256");
  for (const file of ["content/cv.ts", "content/projects.ts", "app/cv/page.tsx"])
    hash.update(readFileSync(file, "utf8").replaceAll("\r\n", "\n"));
  return hash.digest("hex").slice(0, 16);
};
