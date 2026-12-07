export function PaymentMethods() {
  return <div className="space-y-2 text-center">
    <ul aria-label="Payment methods available through Paddle on eligible devices" className="flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">
      {["VISA", "Mastercard", "PayPal", "Apple Pay"].map(method => <li key={method} className="rounded border border-border px-2 py-1">{method}</li>)}
    </ul>
    <p className="text-xs text-muted-foreground">Payment methods vary by location and device.</p>
  </div>;
}
