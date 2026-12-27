import type { Offer } from "./types";

export function serviceIcon(name: string) {
  const value = name.toLowerCase();
  if (value.includes("clean")) return "broom";
  if (value.includes("plumb")) return "pipe-wrench";
  if (value.includes("fan") || value.includes("install")) return "fan";
  return "home-wrench";
}

export function priceLabel(price: number | null, type: string) {
  if (type === "Quote" || price === null) return "Request a quote";
  return `${type === "StartingAt" ? "From " : ""}${price.toFixed(2)}`;
}

export function offerMatchesSearch(offer: Offer, query: string) {
  return [
    offer.serviceName,
    offer.serviceDescription,
    offer.helperName,
    offer.notes,
  ].some((value) => value?.toLowerCase().includes(query));
}
