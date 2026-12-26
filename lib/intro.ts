/** Sent when the opening scene is over, or was skipped. */
export const INTRO_END = "introend";

/**
 * Runs before the page is drawn. The opening scene plays on a fresh visit to the home page, and not when someone comes
 * back, follows a link to a section or asks for less motion. If the page's code is slow or missing, the name just shows.
 */
export const introScript = `try{(()=>{const d=document.documentElement.dataset,n=performance.getEntriesByType("navigation")[0];if(location.pathname!=="/"||location.hash||(n&&n.type==="back_forward")||document.referrer.startsWith(location.origin+"/")||!matchMedia("(prefers-reduced-motion: no-preference)").matches)return;d.intro="wait";const stop=()=>{if(d.intro==="wait"){delete d.intro;dispatchEvent(new Event("${INTRO_END}"))}};setTimeout(()=>{if(!d.introReady)stop()},3500);for(const e of["wheel","touchmove","keydown","pointerdown"])addEventListener(e,stop,{once:true,passive:true})})()}catch{}`;

/** Runs `then` once the opening scene is out of the way: now, if there is none. */
export function afterIntro(then: () => void) {
  if (!document.documentElement.dataset.intro) {
    then();
    return () => {};
  }
  window.addEventListener(INTRO_END, then, { once: true });
  return () => window.removeEventListener(INTRO_END, then);
}
