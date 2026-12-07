import { useRef, useState } from "react";
import { openPaddleLiveCheckout, paddlePrimaryVisible, paddleProductionPreview } from "@/lib/paddleCheckout";
import { trackEvent } from "@/lib/analytics";

export function PaddleCheckoutButton() {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const opening = useRef(false);
  if (!paddlePrimaryVisible) return null;
  async function handleClick() {
    if (paddleProductionPreview || opening.current) return;
    opening.current = true; setBusy(true); setStatus("");
    try {
      await openPaddleLiveCheckout(setStatus);
      trackEvent("buy_button_clicked", { provider: "paddle", location: "pricing" });
      trackEvent("checkout_link_clicked", { provider: "paddle", location: "pricing" });
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Checkout could not open. Please choose Gumroad or PayPal below.");
    } finally { opening.current = false; setBusy(false); }
  }
  return <>
    <button type="button" disabled={paddleProductionPreview || busy} onClick={handleClick} className="inline-flex h-12 w-full min-h-12 items-center justify-center gap-2 rounded-lg bg-gradient-primary px-6 py-3 text-base font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background disabled:opacity-60">
      {busy ? "Opening checkout…" : "Buy Cleanora — $9.99"}
    </button>
    {status && <p role="status" aria-live="polite">{status}</p>}
    {paddleProductionPreview && <p role="status">Local design preview. Payments are disabled.</p>}
  </>;
}
