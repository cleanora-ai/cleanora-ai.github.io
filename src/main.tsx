import { trackEvent } from "./lib/analytics";
import { initializePaddleTransactionLink, installStaticPurchaseButtons } from "./lib/paddleCheckout";
import { createRoot } from "react-dom/client";
import { HelmetProvider } from "react-helmet-async";
import { ThemeProvider } from "next-themes";

import App from "./App.tsx";
import "./index.css";

const redirect = sessionStorage.redirect;

if (redirect) {
  sessionStorage.removeItem("redirect");
  window.history.replaceState(null, "", redirect);
}

const root = document.getElementById("root")!;
const initialPage = { pathname: window.location.pathname, html: root.innerHTML };

createRoot(root).render(
  <HelmetProvider>
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem storageKey="cleanora-theme">
      <App initialPage={initialPage} />
    </ThemeProvider>
  </HelmetProvider>
);


initializePaddleTransactionLink();

import "./purchase.css";
installStaticPurchaseButtons(() => { trackEvent("buy_button_clicked", { provider: "paddle", location: "static-pricing" }); trackEvent("checkout_link_clicked", { provider: "paddle", location: "static-pricing" }); });
