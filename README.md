# Jithendra Gudidha, portfolio

**Live: [portfolio-nu-teal-99.vercel.app](https://portfolio-nu-teal-99.vercel.app)**

My personal site: six AI projects, how each one checks the AI, and a link to the proof behind every number.

![The share picture of the site: Jithendra Gudidha, I build AI that gets checked before it acts](public/share/home.png)

## How it works
- **One 3D scene, 64 blocks.** They burst out of the dot of the "i" in my name and become a new object for each project: books, a padlock, a payment card. The scene is Three.js with React Three Fiber (`components/checker-scene.tsx`), and each object is a short list of blocks (`lib/forms.ts`).
- **It works without 3D.** The same blocks are drawn as SVG on the server, so the page is complete with no JavaScript, no WebGL, a slow device or reduced motion.
- **Project screens open into their pages** and shrink back when you go back (`components/opening.tsx`).
- **Tested in a real browser**: accessibility in both themes, phone to desktop widths, keyboard use, reduced motion and page transitions (`tests/`).

## Built with
Next.js 16, React 19, TypeScript, Tailwind CSS 4, Three.js, React Three Fiber and Playwright.

## Run it
```bash
npm install
npm run dev        # http://localhost:3000
```

Tests run against the production build and use your installed Chrome:

```bash
npm run build
npm test
```

`npm run assets` remakes the share pictures and the CV PDF after a build.

The text, pictures and CV are mine. Please don't reuse them as your own.
