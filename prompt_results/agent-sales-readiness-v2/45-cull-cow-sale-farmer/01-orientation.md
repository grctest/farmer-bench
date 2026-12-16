# Stage 1 — Orientation

Question: does `buildObservation` surface herd animals, cull eligibility and any cull price before a sale?

## What works

- **source-verified** The herd observation and detail view expose species, head, average weight, condition, welfare band, withdrawal and sale-gate state (`lat.md/livestock.md:29`; `observe-views.ts#herdDetailView`).
- **source-verified** The cull quote is published read-only: `cullQuoteForHerd` returns cull class, months late, reason and price per head (`registry-livestock.ts:2575-2610`), and the observation slice uses `defaultCullPriceCentsPerHead` and `cullPriceCurve` for the listed/curve price (`observe-views.ts:1550-1570`).
- **source-verified** Sale-gate alerts surface a herd-level gate in `observe-alerts.ts:4179` (withdrawal/standstill reasons).

## What is missing for an agent

- **source-verified** The observation shows a cull price but not the transport-adjusted net or the commission band that the sale will apply; the agent must call the sale or quote tool to see the realized number.
- **source-verified** There is no per-animal cull-class listing in observation; individual weights are only in the full detail table.

Fix: publish per-animal class/weight and a net-of-fees cull quote in the herd detail.
