const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export function formatCurrency(value) {
  return inrFormatter.format(Number(value) || 0);
}

export function formatCompactCurrency(value) {
  const amount = Number(value) || 0;
  const absoluteAmount = Math.abs(amount);

  if (absoluteAmount >= 10_000_000) {
    return `\u20B9${(amount / 10_000_000).toFixed(2)} Cr`;
  }

  if (absoluteAmount >= 100_000) {
    return `\u20B9${(amount / 100_000).toFixed(1)} L`;
  }

  return formatCurrency(amount);
}
