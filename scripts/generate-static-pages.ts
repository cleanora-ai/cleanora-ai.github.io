import fs from "node:fs";
import path from "node:path";
import { homepageFaqs } from "../src/content/homepageFaqs";
import { syncHomepageFaqs } from "./sync-homepage-faqs";
import { homepageSchema, socialImage } from "../src/lib/seo";

import { categories } from "../src/content/categories";
import { docs } from "../src/content/docs";
import { features } from "../src/content/features";
import {
  seoPages,
  seoPagesByRoute,
  type SeoFaq,
  type SeoPage,
} from "../src/content/seoPages";
import { product, site } from "../src/config/product";
import { getPricingNavigation } from "../src/lib/pricingNavigation";

const SITE_URL = site.url;
const OUTPUT_DIR = path.resolve("public");
const UPDATED_AT = "2026-09-08";
const HOMEPAGE_UPDATED_AT = "2026-12-04";

interface SupportPage {
  route: string;
  title: string;
  description: string;
  kind: "docs" | "feature";
  indexable: boolean;
  canonicalTarget?: string;
  sections: Array<{ title: string; content: string }>;
}

const supportPages: SupportPage[] = [
  ...Object.entries(docs).map(([slug, page]) => ({
    route: `docs/${slug}`,
    title: page.title,
    description: page.description,
    kind: "docs" as const,
    indexable: true,
    sections: page.sections,
  })),
  ...Object.entries(features).map(([slug, page]) => ({
    route: `features/${slug}`,
    title: page.title,
    description: page.description,
    kind: "feature" as const,
    indexable: false,
    canonicalTarget:
      slug === "conflict-safe-moves"
        ? "preview-file-moves-windows"
        : slug === "downloads-cleanup"
          ? "clean-downloads-folder"
          : "blog/offline-ai-file-organizer",
    sections: page.sections,
  })),
];

const redirects: Record<string, string> = {
  "rename-files-automatically": "preview-file-moves-windows",
  "blog/rename-files-automatically": "preview-file-moves-windows",
  "blog/ai-file-organizer-for-windows": "clean-downloads-folder",
  "blog/organize-work-files": "blog/desktop-file-management",
};

const staleRoutes = ["features/smart-file-renaming"];

const allKnownRoutes = new Set([
  ...seoPages.map((page) => page.route),
  ...supportPages.map((page) => page.route),
  ...Object.keys(categories).map((slug) => `category/${slug}`),
  ...Object.keys(redirects),
]);

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function stripIndent(value: string): string {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .join(" ");
}

function absoluteUrl(route = ""): string {
  return `${SITE_URL}/${route ? `${route}/` : ""}`;
}

function canonicalUrl(page: SeoPage): string {
  return page.canonicalUrl ?? absoluteUrl(page.route);
}

function relatedHref(route: string): string {
  return seoPagesByRoute[route]?.canonicalUrl ?? `/${route}/`;
}

function writeRoute(route: string, html: string): void {
  const directory = path.join(OUTPUT_DIR, ...route.split("/"));
  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(path.join(directory, "index.html"), html, "utf8");
}

function words(value: string): string[] {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 2);
}

function uniqueContent(page: SeoPage): string {
  return [
    page.title,
    page.h1,
    page.description,
    page.directAnswer,
    page.problemTitle,
    ...page.problem,
    ...page.steps,
    ...page.examples.flatMap((example) => [
      example.title,
      example.before,
      example.after,
    ]),
    page.comparison.title,
    page.comparison.summary,
    ...page.comparison.rows.flatMap((row) => [
      row.option,
      row.bestFor,
      row.tradeoff,
    ]),
    ...page.faqs.flatMap((faq) => [faq.question, faq.answer]),
  ].join(" ");
}

function shingleSet(value: string, size = 4): Set<string> {
  const tokens = words(value);
  const shingles = new Set<string>();
  for (let index = 0; index <= tokens.length - size; index += 1) {
    shingles.add(tokens.slice(index, index + size).join(" "));
  }
  return shingles;
}

function similarity(left: string, right: string): number {
  const a = shingleSet(left);
  const b = shingleSet(right);
  if (!a.size || !b.size) return 0;

  let intersection = 0;
  for (const value of a) {
    if (b.has(value)) intersection += 1;
  }

  return intersection / (a.size + b.size - intersection);
}

function validatePages(): void {
  const errors: string[] = [];
  const titles = new Map<string, string>();
  const descriptions = new Map<string, string>();

  for (const page of seoPages) {
    const pageWords = words(uniqueContent(page)).length;

    if (!/^[a-z0-9/-]+$/.test(page.route)) {
      errors.push(`${page.route}: route contains unsupported characters`);
    }
    if (pageWords < 260) {
      errors.push(`${page.route}: only ${pageWords} unique source words (minimum 260)`);
    }
    if (page.steps.length < 4) {
      errors.push(`${page.route}: needs at least 4 steps`);
    }
    if (page.examples.length < 2) {
      errors.push(`${page.route}: needs at least 2 examples`);
    }
    if (page.faqs.length < 3) {
      errors.push(`${page.route}: needs at least 3 FAQs`);
    }
    if (page.related.length + (page.contextualLinks?.length ?? 0) < 4) {
      errors.push(`${page.route}: needs at least 4 internal links`);
    }
    if (page.title.length > 65) {
      errors.push(`${page.route}: title is ${page.title.length} characters`);
    }
    if (page.description.length < 120 || page.description.length > 165) {
      errors.push(
        `${page.route}: description is ${page.description.length} characters (target 120-165)`,
      );
    }

    const previousTitle = titles.get(page.title.toLowerCase());
    if (previousTitle) {
      errors.push(`${page.route}: duplicate title also used by ${previousTitle}`);
    }
    titles.set(page.title.toLowerCase(), page.route);

    const previousDescription = descriptions.get(page.description.toLowerCase());
    if (previousDescription) {
      errors.push(
        `${page.route}: duplicate description also used by ${previousDescription}`,
      );
    }
    descriptions.set(page.description.toLowerCase(), page.route);

    for (const relatedRoute of page.related) {
      if (!allKnownRoutes.has(relatedRoute)) {
        errors.push(`${page.route}: broken related route ${relatedRoute}`);
      }
      if (relatedRoute === page.route) {
        errors.push(`${page.route}: links to itself`);
      }
    }
  }

  for (let left = 0; left < seoPages.length; left += 1) {
    for (let right = left + 1; right < seoPages.length; right += 1) {
      const score = similarity(
        uniqueContent(seoPages[left]),
        uniqueContent(seoPages[right]),
      );
      if (score >= 0.32) {
        errors.push(
          `${seoPages[left].route} and ${seoPages[right].route}: ${(score * 100).toFixed(1)}% shingle similarity`,
        );
      }
    }
  }

  if (errors.length) {
    throw new Error(`SEO quality gate failed:\n- ${errors.join("\n- ")}`);
  }
}

function breadcrumbItems(route: string, title: string) {
  if (route === "alternatives") {
    return [
      { name: "Home", url: absoluteUrl() },
      { name: title, url: absoluteUrl(route) },
    ];
  }

  const [section] = route.split("/");
  const sectionNames: Record<string, string> = {
    blog: "Guides",
    alternatives: "Comparisons",
    "use-cases": "Use Cases",
    docs: "Documentation",
    features: "Features",
    category: "Topics",
  };
  const sectionRoutes: Record<string, string> = {
    blog: "category/productivity",
    alternatives: "alternatives",
    "use-cases": "category/productivity",
    docs: "docs/how-it-works",
    features: "clean-downloads-folder",
    category: "",
  };

  if (!sectionNames[section]) {
    return [
      { name: "Home", url: absoluteUrl() },
      { name: title, url: absoluteUrl(route) },
    ];
  }

  return [
    { name: "Home", url: absoluteUrl() },
    { name: sectionNames[section], url: absoluteUrl(sectionRoutes[section]) },
    { name: title, url: absoluteUrl(route) },
  ];
}

function schemaForPage(page: SeoPage): object {
  const breadcrumbs = breadcrumbItems(page.route, page.h1);
  const articleKinds = new Set(["guide", "comparison", "use-case"]);
  const pageUrl = canonicalUrl(page);

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${SITE_URL}/#organization`,
        name: "Cleanora AI",
        url: `${SITE_URL}/`,
        sameAs: ["https://github.com/cleanora-ai"],
        parentOrganization: {
          "@type": "Organization",
          "@id": "https://computoraai.com/#organization",
          name: "Computora AI",
          url: "https://computoraai.com/",
        },
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        name: "Cleanora AI",
        url: `${SITE_URL}/`,
        publisher: { "@id": `${SITE_URL}/#organization` },
      },
      {
        "@type": articleKinds.has(page.kind) ? "Article" : "WebPage",
        "@id": `${pageUrl}#page`,
        url: pageUrl,
        headline: page.h1,
        name: page.title,
        description: page.description,
        dateModified: page.updatedAt,
        inLanguage: "en",
        author: { "@id": `${SITE_URL}/#organization` },
        publisher: { "@id": `${SITE_URL}/#organization` },
        isPartOf: { "@id": `${SITE_URL}/#website` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: breadcrumbs.map((item, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: item.name,
          item: item.url,
        })),
      },
      {
        "@type": "FAQPage",
        mainEntity: page.faqs.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.answer,
          },
        })),
      },
      ...(page.route === "clean-downloads-folder"
        ? [
            {
              "@type": "SoftwareApplication",
              "@id": `${SITE_URL}/#software`,
              name: product.productName,
              url: `${SITE_URL}/`,
              applicationCategory: "UtilitiesApplication",
              operatingSystem: product.platforms.supported.join(", "),
              description:
                "Cleanora classifies and moves files with local metadata-based planning and a preview step before changes are applied.",
              featureList: product.claims,
              offers: {
                "@type": "Offer",
                price: product.price.amount.toFixed(2),
                priceCurrency: "USD",
                url: product.checkoutUrl,
              },
              publisher: { "@id": `${SITE_URL}/#organization` },
            },
          ]
        : []),
    ],
  };
}

function basicSchema(route: string, title: string, description: string): object {
  const breadcrumbs = breadcrumbItems(route, title);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${SITE_URL}/#organization`,
        name: "Cleanora AI",
        url: `${SITE_URL}/`,
        sameAs: ["https://github.com/cleanora-ai"],
        parentOrganization: {
          "@type": "Organization",
          "@id": "https://computoraai.com/#organization",
          name: "Computora AI",
          url: "https://computoraai.com/",
        },
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        name: "Cleanora AI",
        url: `${SITE_URL}/`,
        publisher: { "@id": `${SITE_URL}/#organization` },
      },
      {
        "@type": "WebPage",
        "@id": `${absoluteUrl(route)}#page`,
        url: absoluteUrl(route),
        name: title,
        description,
        dateModified: UPDATED_AT,
        inLanguage: "en",
        isPartOf: { "@id": `${SITE_URL}/#website` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: breadcrumbs.map((item, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: item.name,
          item: item.url,
        })),
      },
    ],
  };
}

function analyticsHead(): string {
  const consentScript = '<script src="/privacy-consent.js"></script>';
  if (!site.analyticsMeasurementId) return consentScript;
  return `${consentScript}
    <script>
      (function () {
        function loadAnalytics() {
          if (!window.SitePrivacy?.optionalServicesAllowed() || window.gtag) return;
          window.dataLayer = window.dataLayer || [];
          window.gtag = function () { window.dataLayer.push(arguments); };
          window.gtag('js', new Date());
          window.gtag('config', '${site.analyticsMeasurementId}', {'anonymize_ip': true});
          var script = document.createElement('script');
          script.async = true;
          script.src = 'https://www.googletagmanager.com/gtag/js?id=${site.analyticsMeasurementId}';
          document.head.appendChild(script);
        }
        loadAnalytics();
        document.addEventListener('cleanora:consent-change', loadAnalytics);
      })();
    </script>`;
}

function renderPricingRoute(route: string, prefix = ""): string {
  const navigation = getPricingNavigation(route);
  if (!navigation) return "";
  return `${prefix}<section data-pricing-route aria-label="Cleanora pricing" style="border-top:1px solid var(--line);padding-top:24px"><p style="color:var(--muted);margin:0 0 8px">${escapeHtml(navigation.context)}</p><a href="${navigation.href}" style="display:inline-flex;align-items:center;min-height:44px">See pricing</a></section>`;
}

function pageStyles(): string {
  return `
    :root{color-scheme:dark;--bg:#0d1110;--card:#171d1a;--line:#303b35;--text:#f0f4f1;--muted:#afbbb3;--green:#65d6a0;--teal:#55c8bd;--gradient:linear-gradient(135deg,var(--green),var(--teal))}
    *{box-sizing:border-box}
    body{margin:0;padding-top:64px;background:var(--bg);color:var(--text);font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;line-height:1.7;-webkit-font-smoothing:antialiased}
    a{color:#8be4b4}a:focus-visible{outline:2px solid var(--green);outline-offset:3px}
    .container{width:min(100% - 40px,980px);margin-inline:auto}
    header{position:fixed;z-index:50;inset:0 0 auto;border-bottom:1px solid var(--line);background:rgba(13,17,16,.9);backdrop-filter:blur(16px)}
    nav{display:flex;align-items:center;justify-content:space-between;min-height:64px;gap:24px}
    nav .links{display:flex;gap:20px;flex-wrap:wrap}
    nav a{text-decoration:none;color:var(--text)}
    .brand{display:flex;align-items:center;gap:9px;color:var(--text);font-weight:800;white-space:nowrap}.brand img{width:32px;height:32px;object-fit:contain}
    nav .links{align-items:center;gap:24px}nav .links a{color:var(--muted);font-size:.9rem}.nav-cta{padding:9px 16px;border-radius:8px;background:var(--gradient);color:#10231a!important;font-weight:800;white-space:nowrap}
    .hero{padding:56px 0 64px;border-bottom:1px solid var(--line)}
    .eyebrow{color:#8be4b4;font-size:.85rem;font-weight:800;letter-spacing:.08em;text-transform:uppercase}
    h1{max-width:850px;margin:12px 0 20px;color:white;font-size:3.5rem;line-height:1.08;letter-spacing:0}
    h2{margin:0 0 18px;color:white;font-size:2rem;line-height:1.25;letter-spacing:0}
    h3{color:white;line-height:1.3}
    .lede{max-width:760px;color:var(--muted);font-size:1.2rem}
    .breadcrumbs{padding-top:28px;color:var(--muted);font-size:.9rem}
    .breadcrumbs a{color:var(--muted)}
    main{padding:60px 0 90px}
    section{margin-bottom:64px}
    .answer,.card,.cta{border:1px solid var(--line);border-radius:12px;background:var(--card);padding:28px}
    .answer{border-color:rgba(101,214,160,.45)}
    .answer p{font-size:1.1rem;margin:0}
    .updated{margin-top:16px;color:#7f8ba0;font-size:.85rem}
    ol{padding-left:24px}
    li{margin-bottom:12px}
    .grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}
    .card p{color:var(--muted)}
    .label{margin-bottom:4px;color:#7f8ba0;font-size:.78rem;font-weight:800;letter-spacing:.06em;text-transform:uppercase}
    .table-wrap{max-width:100%;overflow-x:auto;border:1px solid var(--line);border-radius:12px}table{width:100%;min-width:680px;border-collapse:collapse;background:var(--card)}
    th,td{padding:16px;text-align:left;vertical-align:top;border-bottom:1px solid var(--line)}
    th{color:white}
    td{color:var(--muted)}
    .faq{padding:22px 0;border-bottom:1px solid var(--line)}
    .faq h3{margin:0 0 8px}
    .faq p{margin:0;color:var(--muted)}
    .evidence-facts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin:24px 0}
    .evidence-fact{padding:18px;border:1px solid var(--line);border-radius:14px;background:var(--card)}
    .evidence-fact dt{color:var(--green);font-size:.75rem;font-weight:800;letter-spacing:.08em;text-transform:uppercase}
    .evidence-fact dd{margin:8px 0 0;color:white;font-size:1.05rem;font-weight:700}
    .evidence-media{display:grid;gap:18px;margin-top:24px}
    .evidence-media figure{margin:0;overflow:hidden;border:1px solid var(--line);border-radius:16px;background:var(--card)}
    .evidence-media img,.evidence-media video{display:block;width:100%;height:auto;background:#000}
    .evidence-media figcaption{padding:14px 18px;border-top:1px solid var(--line);color:var(--muted);font-size:.9rem}
    .evidence-note{padding:16px;border:1px solid var(--line);border-radius:12px;background:var(--card);color:var(--muted);font-size:.9rem}
    .related{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
    .related a{display:block;padding:18px;border:1px solid var(--line);border-radius:14px;background:var(--card);text-decoration:none;color:white}
    .cta{text-align:center}
    .button{display:inline-flex;align-items:center;justify-content:center;min-height:48px;margin-top:16px;padding:12px 22px;border-radius:8px;background:var(--gradient);color:#10231a;text-decoration:none;font-weight:800}.button.secondary{margin-left:8px;background:transparent;color:var(--text);border:1px solid var(--line)}
    footer{padding:32px 0;border-top:1px solid var(--line);color:var(--muted)}
    footer a{color:var(--muted)}
    .footer-links{display:flex;flex-wrap:wrap;gap:14px;margin-top:10px}
    @media(max-width:800px){nav .links,.nav-cta{display:none!important}.footer-links{justify-content:center}}@media(max-width:700px){.container,main{width:min(calc(100% - 32px),980px)}.hero{padding:42px 0 48px}h1{font-size:2.5rem}h2{font-size:1.65rem}.lede{font-size:1.08rem}main{padding-top:48px}section{margin-bottom:54px}.answer,.card,.cta{padding:22px}.grid,.related,.evidence-facts{grid-template-columns:1fr}th,td{padding:12px;font-size:.9rem}}`;
}

function relatedTitle(route: string): string {
  const page = seoPagesByRoute[route];
  if (page) return page.h1;

  const support = supportPages.find((item) => item.route === route);
  if (support) return support.title;

  const categorySlug = route.replace("category/", "");
  const category = categories[categorySlug as keyof typeof categories];
  if (category) return category.title;

  return route
    .split("/")
    .at(-1)!
    .split("-")
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(" ");
}

function renderEvidence(page: SeoPage): string {
  if (!page.evidence) return "";

  return `<section aria-labelledby="evidence-title">
    <h2 id="evidence-title">${escapeHtml(page.evidence.title)}</h2>
    <p>${escapeHtml(page.evidence.summary)}</p>
    <dl class="evidence-facts">
      ${page.evidence.facts
        .map(
          (fact) => `<div class="evidence-fact"><dt>${escapeHtml(fact.label)}</dt><dd>${escapeHtml(fact.value)}</dd></div>`,
        )
        .join("")}
    </dl>
    <div class="evidence-media">
      ${page.evidence.media
        .map(
          (item) => `<figure>${
            item.kind === "video"
              ? `<video controls preload="metadata" playsinline aria-label="${escapeHtml(item.alt)}"><source src="${escapeHtml(item.src)}" type="video/mp4"></video>`
              : `<img src="${escapeHtml(item.src)}" alt="${escapeHtml(item.alt)}" loading="lazy">`
          }<figcaption>${escapeHtml(item.caption)}</figcaption></figure>`,
        )
        .join("")}
    </div>
    <p class="evidence-note">${escapeHtml(page.evidence.note)}</p>
  </section>`;
}

function renderComparison(page: SeoPage) {
  return `    <section>
      <h2>${escapeHtml(page.comparison.title)}</h2>
      <p>${escapeHtml(page.comparison.summary)}</p>
      <div style="overflow-x:auto">
        <table>
          <thead><tr><th>${escapeHtml(page.comparison.headers?.option ?? "Option")}</th><th>${escapeHtml(page.comparison.headers?.bestFor ?? "Best for")}</th><th>${escapeHtml(page.comparison.headers?.tradeoff ?? "Tradeoff")}</th></tr></thead>
          <tbody>
            ${page.comparison.rows
              .map(
                (row) => `<tr><th scope="row">${escapeHtml(row.option)}</th><td>${escapeHtml(row.bestFor)}</td><td>${escapeHtml(row.tradeoff)}</td></tr>`,
              )
              .join("")}
          </tbody>
        </table>
      </div>
    </section>`;
}

function renderMainPage(page: SeoPage): string {
  const canonical = canonicalUrl(page);
  const robots = page.indexable === false
    ? "noindex,follow"
    : "index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1";
  const breadcrumbs = breadcrumbItems(page.route, page.h1);
  const schema = JSON.stringify(schemaForPage(page)).replaceAll("<", "\\u003c");
  const isPrimaryProductPage = page.route === "clean-downloads-folder";
  const downloadHref = isPrimaryProductPage ? product.checkoutUrl : "/#download";
  const downloadLabel = isPrimaryProductPage
    ? `Buy Cleanora for Windows — ${product.price.display}`
    : "Download for Windows";

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${escapeHtml(page.title)} | Cleanora</title>
  <meta name="description" content="${escapeHtml(page.description)}">
  <meta name="robots" content="${robots}">
  <link rel="canonical" href="${canonical}">
  <link rel="icon" href="/favicon.ico">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  <link rel="manifest" href="/site.webmanifest">
  <meta property="og:type" content="${page.kind === "landing" ? "website" : "article"}">
  <meta property="og:title" content="${escapeHtml(page.title)}">
  <meta property="og:description" content="${escapeHtml(page.description)}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:site_name" content="${escapeHtml(site.name)}">
  <meta property="og:image" content="${socialImage.url}">
  <meta property="og:image:alt" content="${escapeHtml(page.title)} — ${escapeHtml(site.name)}">
  <meta property="og:image:width" content="${socialImage.width}">
  <meta property="og:image:height" content="${socialImage.height}">
  <meta property="og:locale" content="en_US">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(page.title)}">
  <meta name="twitter:image" content="${socialImage.url}">
  <meta name="twitter:description" content="${escapeHtml(page.description)}">
  <script type="application/ld+json">${schema}</script>
${analyticsHead()}
  <style>${pageStyles()}</style>
</head>
<body>
  <header>
    <nav class="container" aria-label="Primary navigation">
      <a class="brand" href="/"><img src="/icon-192.png" alt="" width="32" height="32">Cleanora AI</a>
      <div class="links">
        <a href="/clean-downloads-folder/">Product</a>
        <a href="/category/productivity/">Guides</a>
        <a href="/alternatives/">Comparisons</a>
        <a href="/docs/privacy/">Privacy details</a>
      </div>
      <a class="nav-cta" href="${downloadHref}">${downloadLabel}</a>
    </nav>
  </header>
  <div class="container breadcrumbs" aria-label="Breadcrumb">
    ${breadcrumbs
      .map((item, index) =>
        index === breadcrumbs.length - 1
          ? `<span aria-current="page">${escapeHtml(item.name)}</span>`
          : `<a href="${item.url.replace(SITE_URL, "") || "/"}">${escapeHtml(item.name)}</a> <span aria-hidden="true">/</span> `,
      )
      .join("")}
  </div>
  <section class="hero">
    <div class="container">
      <div class="eyebrow">${escapeHtml(page.eyebrow)}</div>
      <h1>${escapeHtml(page.h1)}</h1>
      <p class="lede">${escapeHtml(page.description)}</p>
    </div>
  </section>
  <main class="container">
    <section class="answer" aria-labelledby="direct-answer">
      <h2 id="direct-answer">Direct answer</h2>
      <p>${escapeHtml(page.directAnswer)}</p>
      <div class="updated">Reviewed and updated ${escapeHtml(page.updatedAt)}</div>
    </section>
${page.comparisonFirst ? renderComparison(page) + "\n" : ""}${renderEvidence(page)}
    <section>
      <h2>${escapeHtml(page.problemTitle)}</h2>
      ${page.problem.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("")}${page.contextualLinks?.map((link) => `<p>${escapeHtml(link.before)}<a href="${escapeHtml(link.href)}">${escapeHtml(link.anchor)}</a>${escapeHtml(link.after)}</p>`).join("") ?? ""}
    </section>
    <section>
      <h2>Step-by-step workflow</h2>
      <ol>${page.steps.map((step) => `<li>${escapeHtml(step)}</li>`).join("")}</ol>
    </section>
    <section>
      <h2>Use-case examples</h2>
      <div class="grid">
        ${page.examples
          .map(
            (example) => `<article class="card">
              <h3>${escapeHtml(example.title)}</h3>
              <div class="label">Before</div>
              <p>${escapeHtml(example.before)}</p>
              <div class="label">After</div>
              <p>${escapeHtml(example.after)}</p>
            </article>`,
          )
          .join("")}
      </div>
    </section>
${!page.comparisonFirst ? renderComparison(page) : ""}${page.sources ? `
    <section aria-labelledby="comparison-sources">
      <h2 id="comparison-sources">Sources</h2>
      <p>Verified ${escapeHtml(page.updatedAt)} against official publisher documents and Cleanora application source. This comparison is published by Cleanora.</p>
      <ul>${page.sources.map((source) => `<li><a href="${escapeHtml(source.url)}">${escapeHtml(source.label)}</a>: ${escapeHtml(source.note)}</li>`).join("")}</ul>
    </section>` : ""}
    <section>
      <h2>Frequently asked questions</h2>
      ${page.faqs
        .map(
          (faq) => `<article class="faq"><h3>${escapeHtml(faq.question)}</h3><p>${escapeHtml(faq.answer)}</p></article>`,
        )
        .join("")}
    </section>
    <section>
      <h2>Related guides</h2>
      <div class="related">
        ${page.related
          .map(
            (route) => `<a href="${relatedHref(route)}">${escapeHtml(relatedTitle(route))}</a>`,
          )
          .join("")}
      </div>
    </section>
    ${renderPricingRoute(page.route) || `<section class="cta">
      <h2>Organize a folder with Cleanora</h2>
      <p>Classify files locally on Windows, review exact destinations, then apply only the file moves you approve.</p>
      <a class="button" href="${downloadHref}">${downloadLabel}</a>
    </section>`}
  </main>
  <footer><div class="container"><div class="brand"><img src="/icon-192.png" alt="" width="32" height="32">Cleanora AI</div><div class="footer-links"><a href="/category/downloads/">Downloads guides</a><a href="/category/windows/">Windows guides</a><a href="/category/privacy/">Privacy guides</a><a href="/docs/supported-file-types/">Supported file types</a><a href="https://computoraai.com/">Computora AI</a><a href="https://foldoraai.com/">Foldora AI</a><a href="https://galoriaai.com/">Galoria AI</a></div><p class="copyright">Copyright ${new Date().getFullYear()} Cleanora AI</p></div><button type="button" data-cleanora-privacy-open style="display:block;margin:12px auto 0;background:none;border:0;color:inherit;font:inherit;cursor:pointer;text-decoration:underline">Privacy settings</button><nav aria-label="Product policies"><a href="/legal/licensing/">Licensing</a> &middot; <a href="/legal/terms/">Terms of Service</a> &middot; <a href="/legal/privacy/">Privacy Policy</a> &middot; <a href="/legal/refunds/">Refund Policy</a></nav></footer>
</body>
</html>`;
}

function supportFaqs(page: SupportPage): SeoFaq[] {
  if (page.kind === "feature") {
    return [
      {
        question: `What does ${page.title.toLowerCase()} mean in Cleanora?`,
        answer: page.description,
      },
      {
        question: "Can I review the result before applying changes?",
        answer:
          "Yes. Cleanora is designed to show proposed organization and naming changes for review.",
      },
      {
        question: "Does this workflow require cloud file uploads?",
        answer:
          "No. Cleanora performs its file organization workflow locally.",
      },
    ];
  }

  return [
    {
      question: `Where can I learn more about ${page.title.toLowerCase()}?`,
      answer:
        "Use this documentation page as the starting point and contact Cleanora support if the described steps do not resolve the issue.",
    },
    {
      question: "Does Cleanora work locally?",
      answer:
        "Yes. File analysis and organization are designed to run on the local device.",
    },
    {
      question: "Should I back up files before a large change?",
      answer:
        "Yes. Keep a current backup before any bulk file move operation.",
    },
  ];
}

function renderSupportPage(page: SupportPage): string {
  const canonicalRoute = page.canonicalTarget ?? page.route;
  const canonical = absoluteUrl(canonicalRoute);
  const metaDescription =
    page.description.length >= 80
      ? page.description
      : `${page.description} Review the verified formats before organizing a folder.`;
  const robots = page.indexable
    ? "index,follow,max-snippet:-1"
    : "noindex,follow";
  const faqs = supportFaqs(page);
  const steps = page.sections.map((section) => stripIndent(section.content));
  const supportSchema = basicSchema(page.route, page.title, metaDescription) as {
    "@context": string;
    "@graph": object[];
  };
  supportSchema["@graph"].push({
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  });
  const schema = JSON.stringify(supportSchema).replaceAll("<", "\\u003c");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${escapeHtml(page.title)} | Cleanora</title>
  <meta name="description" content="${escapeHtml(metaDescription)}">
  <meta name="robots" content="${robots}">
  <link rel="canonical" href="${canonical}">
  <link rel="icon" href="/favicon.ico">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  <link rel="manifest" href="/site.webmanifest">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${escapeHtml(page.title)}">
  <meta property="og:description" content="${escapeHtml(metaDescription)}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:site_name" content="${escapeHtml(site.name)}">
  <meta property="og:image" content="${socialImage.url}">
  <meta property="og:image:alt" content="Cleanora previewing a local file-organization plan">
  <meta property="og:image:width" content="${socialImage.width}">
  <meta property="og:image:height" content="${socialImage.height}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(page.title)}">
  <meta name="twitter:image" content="${socialImage.url}">
  <meta name="twitter:description" content="${escapeHtml(metaDescription)}">
  <script type="application/ld+json">${schema}</script>
${analyticsHead()}
  <style>${pageStyles()}</style>
</head>
<body>
  <header><nav class="container"><a class="brand" href="/"><img src="/icon-192.png" alt="" width="32" height="32">Cleanora AI</a><div class="links"><a href="/clean-downloads-folder/">Product</a><a href="/docs/privacy/">Privacy details</a></div><a class="nav-cta" href="/#download">Get Cleanora</a></nav></header>
  <div class="container breadcrumbs"><a href="/">Home</a> / <span>${escapeHtml(page.title)}</span></div>
  <section class="hero"><div class="container"><div class="eyebrow">${escapeHtml(page.kind)}</div><h1>${escapeHtml(page.title)}</h1><p class="lede">${escapeHtml(page.description)}</p></div></section>
  <main class="container">
    <section class="answer"><h2>Direct answer</h2><p>${escapeHtml(page.description)} Cleanora keeps the organization workflow local and lets you review changes before applying them.</p></section>
    <section><h2>What to know</h2>${page.sections.map((section) => `<h3>${escapeHtml(section.title)}</h3><p>${escapeHtml(stripIndent(section.content))}</p>`).join("")}</section>
    <section><h2>Step-by-step</h2><ol>${steps.map((step) => `<li>${escapeHtml(step)}</li>`).join("")}</ol></section>
${page.route === "docs/how-it-works" ? `    <section aria-labelledby="workflow-images"><h2 id="workflow-images">What the genuine images show</h2><div class="evidence-media">
      <figure><a href="/evidence/cleanora-plan.png" target="_blank" rel="noopener"><img src="/evidence/cleanora-plan.png" alt="Cleanora start screen with Downloads selected and Smart, File type, and Modified date modes" width="1280" height="900" loading="lazy" decoding="async"></a><figcaption>Application selection screen before preview. The organization modes are visible; no file moves have been approved or applied.</figcaption></figure>
      <figure><a href="/evidence/cleanora-output.png" target="_blank" rel="noopener"><img src="/evidence/cleanora-output.png" alt="Windows File Explorer showing Archives, Code, Documents, Images, Installers, and Other inside Cleanora Organized" width="1280" height="900" loading="lazy" decoding="async"></a><figcaption>Demonstration output after an applied run. It shows physical folders, not the per-file review decisions or classification accuracy.</figcaption></figure>
    </div><p>The available authentic screenshots do not capture the generated preview or confirmation screen. The steps above describe those stages from product documentation.</p></section>` : ""}
    <section><h2>Example</h2><div class="card"><p>Start with a small representative folder, confirm that the resulting names and locations match your workflow, and only then process a larger collection.</p></div></section>
    <section><h2>Frequently asked questions</h2>${faqs.map((faq) => `<article class="faq"><h3>${escapeHtml(faq.question)}</h3><p>${escapeHtml(faq.answer)}</p></article>`).join("")}</section>
    <section><h2>Related resources</h2><div class="related"><a href="/clean-downloads-folder/">Downloads Folder Organizer</a><a href="/preview-file-moves-windows/">Preview File Moves</a><a href="/features/offline-processing/">Offline Processing</a><a href="/docs/privacy/">Cleanora Privacy</a></div></section>${renderPricingRoute(page.route, "\n    ")}
  </main>
  <footer><div class="container"><div class="brand"><img src="/icon-192.png" alt="" width="32" height="32">Cleanora AI</div><div class="footer-links"><a href="/clean-downloads-folder/">Product</a><a href="/docs/install/">Install</a><a href="/docs/privacy/">Privacy details</a><a href="/legal/licensing/">Licensing policy</a> &middot; <a href="/legal/terms/">Terms of Service</a> &middot; <a href="/legal/privacy/">Privacy Policy</a> &middot; <a href="/legal/refunds/">Refund Policy</a><a href="/docs/troubleshooting/">Support</a><a href="https://computoraai.com/">Computora AI</a></div><p class="copyright">Copyright ${new Date().getFullYear()} Cleanora AI</p></div><button type="button" data-cleanora-privacy-open style="display:block;margin:12px auto 0;background:none;border:0;color:inherit;font:inherit;cursor:pointer;text-decoration:underline">Privacy settings</button></footer>
</body>
</html>`;
}

function renderCategoryPage(slug: string): string {
  const category = categories[slug as keyof typeof categories];
  const route = `category/${slug}`;
  const metaDescription = `${category.description} Find focused Cleanora guides and comparisons.`;
  const topicPages = seoPages.filter(
    (page) =>
      page.indexable !== false &&
      (page.topic === slug ||
        (slug === "productivity" && page.topic === "workflows") ||
        (slug === "downloads" && page.route.includes("download")) ||
        (slug === "windows" && page.kind === "comparison")),
  );
  const listedPages = topicPages.length
    ? topicPages
    : seoPages.filter((page) => page.indexable !== false).slice(0, 6);
  const schema = JSON.stringify(
    basicSchema(route, category.title, metaDescription),
  ).replaceAll("<", "\\u003c");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${escapeHtml(category.title)} | Cleanora</title>
  <meta name="description" content="${escapeHtml(metaDescription)}">
  <meta name="robots" content="index,follow,max-snippet:-1">
  <link rel="canonical" href="${absoluteUrl(route)}">
  <link rel="icon" href="/favicon.ico">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  <link rel="manifest" href="/site.webmanifest">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${escapeHtml(category.title)}">
  <meta property="og:description" content="${escapeHtml(metaDescription)}">
  <meta property="og:url" content="${absoluteUrl(route)}">
  <meta property="og:site_name" content="${escapeHtml(site.name)}">
  <meta property="og:image" content="${socialImage.url}">
  <meta property="og:image:alt" content="Cleanora previewing a local file-organization plan">
  <meta property="og:image:width" content="${socialImage.width}">
  <meta property="og:image:height" content="${socialImage.height}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(category.title)}">
  <meta name="twitter:image" content="${socialImage.url}">
  <meta name="twitter:description" content="${escapeHtml(metaDescription)}">
  <script type="application/ld+json">${schema}</script>
${analyticsHead()}
  <style>${pageStyles()}</style>
</head>
<body>
  <header><nav class="container"><a class="brand" href="/"><img src="/icon-192.png" alt="" width="32" height="32">Cleanora AI</a><div class="links"><a href="/clean-downloads-folder/">Product</a><a href="/alternatives/">Comparisons</a></div><a class="nav-cta" href="/#download">Get Cleanora</a></nav></header>
  <div class="container breadcrumbs"><a href="/">Home</a> / <span>Topics</span> / <span>${escapeHtml(category.title)}</span></div>
  <section class="hero"><div class="container"><div class="eyebrow">Topic hub</div><h1>${escapeHtml(category.title)}</h1><p class="lede">${escapeHtml(category.description)} Start with the guide that matches your folder, document type, or workflow.</p></div></section>
  <main class="container">
    <section class="answer"><h2>Direct answer</h2><p>${escapeHtml(category.description)} The resources below cover practical steps, examples, tool comparisons, and related workflows rather than repeating one generic organization template.</p></section>
    <section><h2>Guides in this topic</h2><div class="grid">${listedPages
      .map(
        (page) => `<article class="card"><h3><a href="${relatedHref(page.route)}">${escapeHtml(page.h1)}</a></h3><p>${escapeHtml(page.description)}</p></article>`,
      )
      .join("")}</div></section>
    <section><h2>How to choose a guide</h2><ol><li>Start with the folder or file type causing the most repeated work.</li><li>Use a persona guide when retention, privacy, or project structure matters.</li><li>Read a comparison page before adopting a new automation tool.</li><li>Test every workflow on a small backed-up folder.</li></ol></section>${renderPricingRoute(route, "\n    ")}
  </main>
  <footer><div class="container"><div class="brand"><img src="/icon-192.png" alt="" width="32" height="32">Cleanora AI</div><div class="footer-links"><a href="/clean-downloads-folder/">Product</a><a href="/docs/install/">Install</a><a href="/docs/privacy/">Privacy details</a><a href="/legal/licensing/">Licensing policy</a> &middot; <a href="/legal/terms/">Terms of Service</a> &middot; <a href="/legal/privacy/">Privacy Policy</a> &middot; <a href="/legal/refunds/">Refund Policy</a><a href="/docs/troubleshooting/">Support</a><a href="https://computoraai.com/">Computora AI</a></div><p class="copyright">Copyright ${new Date().getFullYear()} Cleanora AI</p></div><button type="button" data-cleanora-privacy-open style="display:block;margin:12px auto 0;background:none;border:0;color:inherit;font:inherit;cursor:pointer;text-decoration:underline">Privacy settings</button></footer>
</body>
</html>`;
}

function renderRedirect(from: string, to: string): string {
  const target = `/${to}/`;
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="robots" content="noindex,follow">
  <link rel="canonical" href="${absoluteUrl(to)}">
  <meta http-equiv="refresh" content="0;url=${target}">
  <title>Moved | Cleanora</title>
</head>
<body>
  <p>This page moved to <a href="${target}">${escapeHtml(relatedTitle(to))}</a>.</p>
  <script>window.location.replace(${JSON.stringify(target)});</script>
</body>
</html>`;
}

function renderFreeToolsPage(): string {
  const url = absoluteUrl("tools");
  const title = "Free Downloads Folder Cleanup Checklist and Guides";
  const description = "Review a crowded Windows Downloads folder before sorting. Track a checklist for documents, images, archives, and installers without scanning or deleting files.";
  const schema = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: title,
    url,
    description,
    inLanguage: "en",
    dateModified: "2026-11-13",
    isPartOf: { "@id": `${SITE_URL}/#website` },
  }).replaceAll("<", "\\u003c");
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${title} | Cleanora</title>
  <meta name="description" content="${description}">
  <meta name="robots" content="index,follow">
  <link rel="canonical" href="${url}">
  <link rel="icon" href="/favicon.ico">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${socialImage.url}">
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">${schema}</script>
${analyticsHead()}
  <style>${pageStyles()}
    .tool-panel{padding:28px;border:1px solid var(--line);border-radius:12px;background:var(--card)}
    .tool-list{list-style:none;padding:0;margin:18px 0}
    .tool-list li{margin:0;border-top:1px solid var(--line)}
    .tool-list label{display:flex;align-items:flex-start;gap:14px;padding:17px 0;cursor:pointer}
    .tool-list input{flex:none;width:20px;height:20px;margin:4px 0 0;accent-color:var(--primary)}
    .tool-list strong{display:block;color:var(--text)}
    .tool-list span{color:var(--muted)}
    .tool-progress{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}
    .tool-progress button{min-height:44px;padding:9px 16px;border:1px solid var(--primary);border-radius:8px;background:transparent;color:var(--text);font:inherit;cursor:pointer}
    .tool-progress button:focus-visible{outline:2px solid var(--primary);outline-offset:3px}
    .tool-links{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
    .tool-links a{display:block;min-height:44px;padding:16px;border:1px solid var(--line);border-radius:10px;background:var(--card)}
    @media(max-width:700px){.tool-panel{padding:20px}.tool-links{grid-template-columns:1fr}}
  </style>
</head>
<body>
  <header><nav class="container" aria-label="Primary navigation"><a class="brand" href="/"><img src="/icon-192.png" alt="" width="32" height="32">Cleanora AI</a><div class="links"><a href="/clean-downloads-folder/">Product</a><a href="/category/productivity/">Guides</a><a href="/tools/" aria-current="page">Free Tool</a><a href="/docs/privacy/">Privacy details</a></div><a class="nav-cta" href="/#download">Download for Windows</a></nav></header>
  <div class="container breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <span aria-current="page">Free tool</span></div>
  <section class="hero"><div class="container"><div class="eyebrow">Free Windows folder resource</div><h1>Plan a safer Downloads cleanup</h1><p class="lede">Use this checklist to decide what to keep, archive, or review before moving a mixed batch of files. Progress stays in this browser.</p></div></section>
  <main class="container">
    <section class="answer" aria-labelledby="quick-answer"><h2 id="quick-answer">How should I start?</h2><p>Choose one manageable batch in Downloads. Keep documents and images you still use, archive older items you need for reference, and leave uncertain files for review. Organizing means putting files where you can find them; deletion is a separate decision.</p></section>
    <section class="tool-panel" aria-labelledby="checklist-title">
      <h2 id="checklist-title">Downloads folder cleanup checklist</h2>
      <p>Check each step after doing it in File Explorer. This page cannot access your folder, scan files, upload anything, move files, or delete anything.</p>
      <div class="tool-progress"><output id="tool-progress" aria-live="polite">0 of 6 steps complete</output><button id="tool-reset" type="button">Reset checklist</button></div>
      <ol class="tool-list" id="tool-list">
        <li><label><input type="checkbox"><span><strong>Protect important items.</strong> Make a copy of work, financial, and personal files you cannot replace, then check that the copy opens.</span></label></li>
        <li><label><input type="checkbox"><span><strong>Sort by broad type.</strong> Identify documents, spreadsheets, presentations, images, archives, and installers before choosing destinations.</span></label></li>
        <li><label><input type="checkbox"><span><strong>Review application dependencies.</strong> A downloaded installer or archive may still be needed for setup, repair, or a project. Confirm its purpose before moving it.</span></label></li>
        <li><label><input type="checkbox"><span><strong>Compare similar filenames.</strong> Numbered copies can contain different edits. Open and compare them yourself; this checklist does not detect duplicates.</span></label></li>
        <li><label><input type="checkbox"><span><strong>Decide keep, archive, or review.</strong> Move only files whose destination is clear and leave uncertain items in place.</span></label></li>
        <li><label><input type="checkbox"><span><strong>Verify after a small batch.</strong> Open a few files from their new folders and make sure no application workflow was disrupted.</span></label></li>
      </ol>
      <noscript><p>The steps remain readable without JavaScript. Enable JavaScript to track and reset progress.</p></noscript>
    </section>
    <section aria-labelledby="more-guidance"><h2 id="more-guidance">More free resources</h2><div class="tool-links"><a href="/free-downloads-organizer/">Free Downloads Organizer</a><a href="/tools/metadata-planner/">Preview folders by file type and date</a><a href="/preview-file-moves-windows/">Why exact destination previews matter</a><a href="/docs/supported-file-types/">Check Cleanora's supported file types</a></div></section>
    <section class="cta" aria-labelledby="product-step"><h2 id="product-step">When a reviewed organizer helps</h2><p>Manual sorting is enough for a small folder. For a larger Windows 10 or 11 folder, Cleanora classifies supported files locally from filenames and metadata, then shows exact proposed destinations and conflicts before you apply moves. Scan and preview are available without a license; applying or undoing moves requires activation. Cleanora does not read document contents, detect duplicates, or delete files automatically. Its license costs ${product.price.display} once; download, activation, and periodic license validation require internet access.</p><a class="button" href="/clean-downloads-folder/">See Cleanora's workflow and purchase options</a></section>
  </main>
  <footer><div class="container"><div class="brand"><img src="/icon-192.png" alt="" width="32" height="32">Cleanora AI</div><div class="footer-links"><a href="/">Home</a><a href="/docs/how-it-works/">How it works</a><a href="/docs/privacy/">Privacy details</a><a href="/legal/licensing/">Licensing policy</a> &middot; <a href="/legal/terms/">Terms of Service</a> &middot; <a href="/legal/privacy/">Privacy Policy</a> &middot; <a href="/legal/refunds/">Refund Policy</a><a href="/docs/install/">Install</a></div><p class="copyright">Copyright ${new Date().getFullYear()} Cleanora AI</p></div><button type="button" data-cleanora-privacy-open style="display:block;margin:12px auto 0;background:none;border:0;color:inherit;font:inherit;cursor:pointer;text-decoration:underline">Privacy settings</button></footer>
  <script>(function(){var items=Array.from(document.querySelectorAll('#tool-list input[type="checkbox"]'));var output=document.getElementById('tool-progress');var reset=document.getElementById('tool-reset');var key='cleanora-downloads-cleanup-v1';try{var saved=JSON.parse(localStorage.getItem(key)||'[]');items.forEach(function(item,index){item.checked=saved.includes(index)})}catch(error){}function update(){var checked=items.map(function(item,index){return item.checked?index:-1}).filter(function(index){return index>=0});output.textContent=checked.length+' of '+items.length+' steps complete';reset.disabled=checked.length===0;try{localStorage.setItem(key,JSON.stringify(checked))}catch(error){}}items.forEach(function(item){item.addEventListener('change',update)});reset.addEventListener('click',function(){items.forEach(function(item){item.checked=false});update()});update()})();</script>
</body>
</html>`;
}

function writeSitemap(): void {
  const entries = [
    { route: "", updatedAt: HOMEPAGE_UPDATED_AT },
    { route: "free-downloads-organizer", updatedAt: "2026-12-27" },
    { route: "tools", updatedAt: "2026-11-13" },
    { route: "tools/metadata-planner", updatedAt: "2026-11-13" },
    ...seoPages
      .filter((page) => page.indexable !== false)
      .map((page) => ({ route: page.route, updatedAt: page.updatedAt })),
    ...supportPages
      .filter((page) => page.indexable && !page.canonicalTarget)
      .map((page) => ({ route: page.route, updatedAt: UPDATED_AT })),
    ...Object.keys(categories).map((slug) => ({
      route: `category/${slug}`,
      updatedAt: UPDATED_AT,
    })),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map(
    (entry) => `  <url>
    <loc>${absoluteUrl(entry.route)}</loc>
    <lastmod>${entry.updatedAt}</lastmod>
  </url>`,
  )
  .join("\n")}
</urlset>
`;
  fs.writeFileSync(path.join(OUTPUT_DIR, "sitemap.xml"), xml, "utf8");
}

function writeRobots(): void {
  const robots = `User-agent: *
Allow: /

User-agent: OAI-SearchBot
Allow: /

User-agent: GPTBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: Google-Extended
Allow: /

Sitemap: ${SITE_URL}/sitemap.xml
`;
  fs.writeFileSync(path.join(OUTPUT_DIR, "robots.txt"), robots, "utf8");
}

function writeLlmsTxt(): void {
  const featured = seoPages
    .filter(
      (page) =>
        page.indexable !== false &&
        ["landing", "comparison", "use-case"].includes(page.kind),
    )
    .map(
      (page) =>
        `- [${page.h1}](${absoluteUrl(page.route)}): ${page.description}`,
    )
    .join("\n");

  const content = `# Cleanora AI

> Cleanora is a Downloads folder organizer and automatic folder organizer for Windows. It sorts files from the folder you choose into suggested categories, then lets you preview and approve the moves. File names, types and dates are analyzed locally; document contents are not read.

## Official product facts

- Canonical website: ${SITE_URL}/
- Product category: Local Windows file organizer and Downloads folder organizer
- Supported platforms: ${product.platforms.supported.join(", ")}
- Current one-time price: USD ${product.price.amount.toFixed(2)}
- Official purchase page: ${product.checkoutUrl}
- Publisher: Computora AI (https://computoraai.com/)
- Official GitHub organization: https://github.com/cleanora-ai
- Support: ${site.supportEmail}
- Privacy model: File scanning and classification run locally without cloud file uploads.
- Connectivity: Purchase, download, license activation and periodic license validation need internet access; file analysis remains local.
- Analysis scope: Filenames, extensions, dates and metadata; document contents are not read.
- Safety model: Users preview exact destinations before applying moves; Cleanora does not silently overwrite or automatically delete files.

## Core pages

- [Free Downloads Organizer](https://cleanoraai.com/free-downloads-organizer/): See Downloads by file category, size and modified date. Customize destination folders and export a sorting plan locally in your browser. The free browser planner exports JSON only. The paid Cleanora app can move approved files on Windows.

${featured}

## Documentation

- [Privacy](${absoluteUrl("docs/privacy")})
- [How Cleanora works](${absoluteUrl("docs/how-it-works")})
- [Supported file types](${absoluteUrl("docs/supported-file-types")})
`;
  fs.writeFileSync(path.join(OUTPUT_DIR, "llms.txt"), content, "utf8");
}

syncHomepageFaqs(homepageFaqs, homepageSchema(homepageFaqs));
validatePages();
writeRoute("tools", renderFreeToolsPage());

for (const route of staleRoutes) {
  fs.rmSync(path.join(OUTPUT_DIR, ...route.split("/")), {
    recursive: true,
    force: true,
  });
}

for (const page of seoPages) {
  writeRoute(page.route, renderMainPage(page));
}

for (const page of supportPages) {
  writeRoute(page.route, renderSupportPage(page));
}

for (const slug of Object.keys(categories)) {
  writeRoute(`category/${slug}`, renderCategoryPage(slug));
}

for (const [from, to] of Object.entries(redirects)) {
  writeRoute(from, renderRedirect(from, to));
}

writeSitemap();
writeRobots();
writeLlmsTxt();

console.log(
  `Generated ${seoPages.length} quality-gated SEO pages, ${supportPages.length} support pages, ${Object.keys(categories).length} topic hubs, and ${Object.keys(redirects).length} consolidating redirects.`,
);

