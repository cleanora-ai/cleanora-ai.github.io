import { motion } from "framer-motion";
import { Menu, Wrench } from "lucide-react";
import { useTheme } from "next-themes";

import { trackEvent } from "@/lib/analytics";
import { product } from "@/config/product";

const Navbar = () => {
  const { theme, setTheme } = useTheme();
  return (
    <motion.nav
      initial={false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="fixed top-0 left-0 right-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-xl"
    >
      <div className="container flex h-16 items-center justify-between gap-1 px-3 sm:gap-2 sm:px-8">
        <a href="/" className="flex shrink-0 items-center gap-2 whitespace-nowrap text-base font-bold text-foreground sm:text-lg">
          <img src="/icon-192.png" alt="Cleanora AI" className="h-8 w-8 object-contain" />
          Cleanora AI
        </a>
        <div className="hidden items-center gap-5 xl:flex">
          <a href="https://computoraai.com/" className="text-sm text-muted-foreground transition-colors hover:text-foreground">Computora AI</a>
          <a href="/#features" className="text-sm text-muted-foreground transition-colors hover:text-foreground">Features</a>
          <a href="/#how-it-works" className="text-sm text-muted-foreground transition-colors hover:text-foreground">How It Works</a>
          <a href="/alternatives/" className="text-sm text-muted-foreground transition-colors hover:text-foreground">Comparisons</a>
          <a href="/free-downloads-organizer/" className="text-sm text-muted-foreground transition-colors hover:text-foreground">Free Tool</a>
          <a href="/#download" className="text-sm text-muted-foreground transition-colors hover:text-foreground">Download</a>
          <a href="/#faq" className="text-sm text-muted-foreground transition-colors hover:text-foreground">FAQ</a>
        </div>
        <select
          aria-label="Color theme"
          value={theme ?? "system"}
          onChange={(event) => setTheme(event.target.value)}
          className="h-11 w-16 shrink-0 rounded-lg border border-border bg-card px-1 text-sm font-medium text-foreground sm:w-24 sm:px-2"
        >
          <option value="system">Auto</option>
          <option value="light">Light</option>
          <option value="dark">Dark</option>
        </select>
        <a href="/free-downloads-organizer/" aria-label="Free tool" title="Free tool" className="inline-flex h-11 w-11 shrink-0 items-center justify-center gap-2 text-sm font-semibold text-foreground sm:w-auto xl:hidden"><Wrench className="h-4 w-4" aria-hidden="true" /><span className="hidden sm:inline">Free Tool</span></a>
        <a href="/#download" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-border text-muted-foreground sm:hidden" aria-label="Open download section">
          <Menu className="h-5 w-5" />
        </a>
        <a
          href={product.checkoutUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => {
            trackEvent("platform_download_cta_clicked", { platform: "windows", location: "header" });
          }}
          className="hidden rounded-lg bg-gradient-primary px-5 py-2 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background sm:inline-flex"
        >
          Download for Windows
        </a>
      </div>
    </motion.nav>
  );
};

export default Navbar;
