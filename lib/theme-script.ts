export const THEME_KEY = "theme";

/** Runs before the page is drawn, so a remembered light theme never flashes dark. Kept apart because the server renders it. */
export const themeScript = `try{if(localStorage.getItem("${THEME_KEY}")==="light")document.documentElement.dataset.theme="light"}catch{}`;
