# Stage 9 — Wean, sell and cull

Verdict: works. Evidence: source-verified.

`cullClassForHerd:1471-1490` assigns `open_cow` from breeding status, `daysOpen > 90` or BCS ≤ 2; a cull cow earns 140,000¢/head, a weaned calf 150,000¢/head. `livestockSaleGate:274-411` enforces standstill, quarantine, withdrawal and maturity with specific codes; `processorDeliveryAcceptance:738-800` prices from persisted grade and condition. Selling a calf below wean weight forfeits value; holding past FCR 6 wastes feed; culling an open/low-condition cow early loses future calves.

Every outlet applies the same settled truth; no caller can override weight, grade or price. No runtime probe was performed, so the economics are source-derived.
