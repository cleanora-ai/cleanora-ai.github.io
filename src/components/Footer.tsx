import { site } from "@/config/product";
import { trackEvent } from "@/lib/analytics";
import RelatedProducts from "@/components/RelatedProducts";

const Footer = () => {
  return (
    <footer className="border-t border-border py-12">
      <div className="container">
        <RelatedProducts />
        <div className="flex flex-col items-center justify-between gap-8 md:flex-row">
          <a href="/" className="flex items-center gap-2 text-lg font-bold text-foreground">
            <img src="/icon-192.png" alt="" className="h-8 w-8 object-contain" />
            Cleanora AI
          </a>
          <a href="https://computoraai.com/" className="group inline-flex items-center gap-2 rounded-full border border-border bg-secondary/40 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-primary transition-shadow group-hover:shadow-[0_0_10px_hsl(var(--primary))]" />
            By Computora AI
          </a>

          <nav className="flex flex-wrap items-center justify-center gap-6 text-sm text-muted-foreground" aria-label="Footer navigation">
            <a
              href="/#download"
              onClick={() => {
                trackEvent("platform_download_cta_clicked", { platform: "windows", location: "footer" });
              }}
              className="transition-colors hover:text-foreground"
            >
              Download for Windows
            </a>
            <a href="/#features" className="transition-colors hover:text-foreground">
              Features
            </a>
            <a href="/#business" className="transition-colors hover:text-foreground">
              Business
            </a>
            <a href="/docs/install/" className="transition-colors hover:text-foreground">
              Install
            </a>
            <a href="/docs/privacy/" className="transition-colors hover:text-foreground">
              Privacy
            </a>
            <a href="/legal/licensing/" className="transition-colors hover:text-foreground">Licensing</a>
            <a href="/legal/terms/" className="transition-colors hover:text-foreground">Terms of Service</a>
            <a href="/legal/privacy/" className="transition-colors hover:text-foreground">Privacy Policy</a>
            <a href="/legal/refunds/" className="transition-colors hover:text-foreground">Refund Policy</a>
            <button type="button" data-cleanora-privacy-open className="transition-colors hover:text-foreground">Privacy settings</button>
            <a href="/docs/troubleshooting/" className="transition-colors hover:text-foreground">
              Support
            </a>
            <a href="https://computoraai.com/" className="transition-colors hover:text-foreground">
              Computora AI desktop software
            </a>
          </nav>

          <a
            href={`mailto:${site.supportEmail}`}
            onClick={() => trackEvent("contact_support_clicked", { location: "footer" })}
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            {site.supportEmail}
          </a>
        </div>

        <p className="mt-8 text-center text-xs text-muted-foreground">
          Copyright {new Date().getFullYear()} Cleanora AI. All rights reserved.
        </p>
      </div>
    </footer>
  );
};

export default Footer;
