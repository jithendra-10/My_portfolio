import Link from "next/link";
import { HeaderBar } from "./header-bar";
import { NavLink } from "./nav-link";
import { ThemeSwitch } from "./theme-switch";

export function Header() {
  return (
    <HeaderBar>
      <div className="shell flex items-center justify-between gap-3 py-5">
        <Link href="/" aria-label="Jithendra" className="wide font-display text-[14px] min-[360px]:text-[15px] min-[400px]:text-[17px] sm:text-[20px]">
          J<span className="name-end">ithendra</span>
        </Link>
        <nav aria-label="Main" className="flex items-center gap-1.5 text-[13px] min-[360px]:gap-2.5 min-[360px]:text-[15px] min-[400px]:gap-3 min-[400px]:text-[16px] sm:gap-5 sm:text-[18px]">
          <NavLink href="/work">Work</NavLink>
          <NavLink href="/resume">Resume</NavLink>
          <Link href="/#contact" className="nav-link">Contact</Link>
          <ThemeSwitch />
        </nav>
      </div>
    </HeaderBar>
  );
}

export function Footer() {
  return (
    <footer className="shell print:hidden flex flex-wrap justify-between gap-4 border-t border-rule py-8 text-[16px] text-muted">
      <p>Jithendra Gudidha</p>
      <p>Each project’s proof links to where it was measured.</p>
      <p><Link href="/notes" className="link">Notes</Link></p>
    </footer>
  );
}
