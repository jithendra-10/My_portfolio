import Link from "next/link";

export default function NotFound() {
  return (
    <div className="shell py-28">
      <h1 className="narrow text-[clamp(2.4rem,6vw,5rem)]">There’s no page here</h1>
      <p className="mt-6">The address may be mistyped, or the page has moved.</p>
      <Link href="/#work" className="button mt-8">See the work</Link>
    </div>
  );
}
