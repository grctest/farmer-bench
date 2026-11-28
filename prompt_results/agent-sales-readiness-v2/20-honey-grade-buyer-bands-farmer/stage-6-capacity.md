# Stage 6 — Capacity

Design intent: the buyer band must limit the quantity the agent can sell, not just display a label.

Current source: `buyerChannelGate` computes `channelCapacityLb`/`saleableLb` (`apiary-quality.ts:868-897`: preferred 2000 lb, reliable 500, watch/suspended 100). The sale refuses the **whole** sale when `quantity > saleableLb` (`registry-livestock-sales.ts:895-907`), posting no cash — F20-01 (Medium). Capacity is also absent from observation (stage 1). Caller-declared bands cannot upgrade capacity because `derivedApiaryBuyerStanding` is authoritative (`:859`).

Verdict: **cap is enforced but all-or-nothing.** Fix: settle `Math.min(quantity, saleableLb)`, report the remainder, and publish `saleableLb` in observation. [source-verified]
