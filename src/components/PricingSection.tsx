import { PaymentMethods } from "@/components/PaymentMethods";
import { Check, CreditCard, ShieldCheck } from "lucide-react";

import { product, site } from "@/config/product";
import { trackEvent } from "@/lib/analytics";
import { paddlePrimaryVisible } from "@/lib/paddleCheckout";
import { PaddleCheckoutButton } from "@/components/PaddleCheckoutButton";

const included = [
  "Windows-only desktop app",
  "Local planning, preview, and conflict checks",
  "Undo and local history after approved changes",
  "License-required apply and undo actions",
  "Scan and preview access without a license",
];

const comparisons = [
  {
    title: "Cleanora vs manual sorting",
    bestFor: "Messy folders with repeated cleanup work",
    difference:
      "Cleanora proposes category folders and exact destinations in a batch, then you review the plan before applying changes.",
  },
  {
    title: "Cleanora vs rules-based tools",
    bestFor: "Files with inconsistent names or mixed document types",
    difference:
      "Rules are useful for custom workflows. Cleanora is useful when you want local, deterministic classification without authoring rules first.",
  },
  {
    title: "Cleanora vs cloud AI organizers",
    bestFor: "Private documents, invoices, work files, and local folders",
    difference:
      "Cleanora is built around local analysis, so files do not need to be uploaded to a cloud organizer.",
  },
];

const PricingSection = () => {
  return (
    <section id="download" className="section-padding border-t border-border">
      <div className="container">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-3xl font-bold text-foreground md:text-5xl">
            Simple <span className="text-gradient">pricing</span>
          </h2>
          <p className="mt-4 text-muted-foreground md:text-lg">
            Pay once, use forever. No subscriptions.
          </p>
        </div>

        <div className="mx-auto mt-12 grid max-w-5xl gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="purchase-panel rounded-xl border border-primary/30 bg-card p-8">
            <div className="text-sm font-semibold uppercase tracking-wide text-primary">
              <span aria-hidden="true">🔥</span> {product.price.label}
            </div>
            <div className="mt-4 text-xs text-muted-foreground">Planned regular price</div>
            <div className="mt-1 flex flex-wrap items-end gap-2">
              <span className="pb-1 text-4xl font-semibold text-muted-foreground line-through">{product.price.referenceDisplay}</span>
              <span className="text-5xl font-extrabold text-foreground">
                {product.price.display}
              </span>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
              Lifetime license. No subscription.
            </p>
            <p className="mt-4 text-sm text-muted-foreground">
              License key emailed instantly after successful payment.
            </p>

            <p className="purchase-tax">Prices in USD. Any applicable tax is shown before you pay.</p>
            <div className="purchase-options mt-8 flex flex-col gap-3">
              <PaddleCheckoutButton />
              {paddlePrimaryVisible && <PaymentMethods />}
              {!paddlePrimaryVisible && <a
              href={product.checkoutUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent("platform_download_cta_clicked", { platform: "windows", location: "download" })}
                className={paddlePrimaryVisible ? "text-center text-sm underline underline-offset-4 text-muted-foreground hover:text-foreground" : "inline-flex h-12 w-full min-h-12 items-center justify-center gap-2 rounded-lg bg-gradient-primary px-6 py-3 text-base font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background"}
              >
              {!paddlePrimaryVisible && <CreditCard className="h-5 w-5" />}
              {paddlePrimaryVisible ? "Prefer Gumroad? Buy here" : "Buy with card"}
              </a>}
              <a
              href={product.paypalUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                trackEvent("buy_button_clicked", { provider: "paypal", location: "pricing" });
                trackEvent("checkout_link_clicked", { provider: "paypal", location: "pricing" });
              }}
                className="inline-flex h-12 w-full min-h-12 items-center justify-center rounded-lg bg-[#FFC439] px-6 py-3 text-base font-semibold text-black transition-opacity hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background"
              >
              Pay with PayPal
              </a>
              {paddlePrimaryVisible && <a
              href={product.checkoutUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent("platform_download_cta_clicked", { platform: "windows", location: "download" })}
                className="inline-flex h-12 min-h-12 w-full items-center justify-center gap-2 rounded-lg border border-border bg-transparent px-6 py-3 text-base font-semibold text-foreground transition-colors hover:border-primary/50 hover:bg-secondary/40 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background"
              >
                <span aria-hidden="true" className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded bg-[#ff90e8] p-1"><img src="/gumroad-mark.svg" alt="" width="16" height="16" /></span>
                Buy via Gumroad
              </a>}
              {paddlePrimaryVisible && <p className="text-center text-xs text-muted-foreground">Secure payment through Paddle.</p>}
            </div>

            <p className="purchase-help mt-4">Need help? <a href="mailto:support@computoraai.com">Email support</a>.</p>

          </div>

          <div className="grid gap-6">
            <div className="purchase-info"><details><summary>Compatibility and activation</summary>            <div className="mt-6 flex items-start gap-2 text-sm text-muted-foreground">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <p>
                Cleanora classifies filenames and metadata locally after installation without reading file contents.
              </p>
            </div></details></div>
            <div className="rounded-xl border border-border bg-card p-6">
              <h3 className="text-xl font-semibold text-foreground">What the app gives you</h3>
              <ul className="mt-4 space-y-3">
                {included.map((item) => (
                  <li key={item} className="flex gap-3 text-sm text-muted-foreground">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <div className="rounded-xl border border-border bg-card p-6">
                <h3 className="text-lg font-semibold text-foreground">Supported systems</h3>
                <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                  <li>Windows 10</li>
                  <li>Windows 11</li>
                </ul>
              </div>

              <div className="rounded-xl border border-border bg-card p-6">
                <h3 className="text-lg font-semibold text-foreground">After purchase</h3>
                <ol className="mt-3 list-decimal space-y-2 pl-5 text-base leading-relaxed"><li>Open your license email and copy your key.</li><li>Download and install Cleanora using your purchase instructions.</li><li>Open the app, paste your key and choose Activate.</li></ol><p className="mt-3 text-base"><a href="/docs/install/" className="underline underline-offset-4">Step-by-step installation guide</a></p>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-6">
              <h3 className="text-xl font-semibold text-foreground">How Cleanora compares</h3>
              <div className="mt-4 grid gap-3">
                {comparisons.map((comparison) => (
                  <div key={comparison.title} className="rounded-lg border border-border/80 bg-secondary/40 p-4">
                    <h4 className="font-semibold text-foreground">{comparison.title}</h4>
                    <p className="mt-1 text-sm text-muted-foreground">
                      <span className="font-medium text-secondary-foreground">Best for:</span> {comparison.bestFor}
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{comparison.difference}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-6">
              <h3 className="text-lg font-semibold text-foreground">Need help?</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Use the FAQ if you need installation guidance, licensing details, or want to understand the local workflow before downloading.
              </p>
              <a
                href={site.helpHref}
                onClick={() => trackEvent("contact_support_clicked", { location: "download" })}
                className="mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:border-primary/50"
              >
                See FAQ
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default PricingSection;

