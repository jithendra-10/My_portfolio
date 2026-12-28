import { personal, skillGroups, summary } from "@/content/cv";
import type { notes } from "@/content/notes";
import type { Project } from "@/content/projects";
import { siteUrl } from "./site";

const person = { "@type": "Person", "@id": `${siteUrl}/#person`, name: "Jithendra Gudidha", url: siteUrl };

/** Text for a JSON-LD script tag. */
export const jsonLd = (data: object) => ({ __html: JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c") });

/** Tells search engines who the site is about. */
export const aboutSchema = {
  "@graph": [
    { "@type": "WebSite", "@id": `${siteUrl}/#website`, name: person.name, url: siteUrl, inLanguage: "en", publisher: { "@id": person["@id"] } },
    {
      "@type": "ProfilePage",
      url: siteUrl,
      isPartOf: { "@id": `${siteUrl}/#website` },
      mainEntity: {
        ...person,
        description: summary,
        email: `mailto:${personal.email}`,
        address: { "@type": "PostalAddress", addressLocality: "Hyderabad", addressCountry: "IN" },
        affiliation: { "@type": "CollegeOrUniversity", name: personal.education[0].place },
        knowsAbout: skillGroups.flatMap((g) => g.skills),
        sameAs: personal.profiles.map((p) => p.href),
      },
    },
  ],
};

/** What a project is, where its code is, and where its page sits. Team projects say contributor, not author. */
export const projectSchema = (p: Project) => {
  const url = `${siteUrl}/work/${p.slug}`;
  return {
    "@graph": [
      {
        "@type": "SoftwareSourceCode",
        name: p.name,
        description: p.summary,
        url,
        image: `${siteUrl}/share/${p.slug}.png`,
        codeRepository: p.links.find((l) => l.label === "View code")?.href,
        keywords: p.stack.join(", "),
        [/^solo/i.test(p.credit) ? "author" : "contributor"]: person,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [["Home", siteUrl], ["Work", `${siteUrl}/work`], [p.name, url]].map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })),
      },
    ],
  };
};

export const noteSchema = (n: (typeof notes)[number]) => ({
  "@type": "BlogPosting",
  headline: n.title,
  description: n.summary,
  datePublished: n.date,
  url: `${siteUrl}/notes/${n.slug}`,
  image: `${siteUrl}/share/${n.project}.png`,
  author: person,
});
