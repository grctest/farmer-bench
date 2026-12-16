# Stage 7 — Decision effect

Question: does refreshing a stale item change a work order or settled outcome?

## What works

- Stale imagery cannot be applied: `applyImageryPrescription` refuses an expired order before writing per-zone irrigation factors, so a stale reading cannot silently change variable irrigation (`imagery.ts` lines 274–284). Variable irrigation factors then scale irrigation settlement (`src/farmbench/engine/variable-irrigation.ts`).
- Fresh price advice can move a spot sale inside the 1% cap (`market-advice.ts#adviceSalePriceMultiplier`), and storm/frost advice gates work orders (`src/farmbench/tools/registry-work-orders.ts`).
- Advice reads inside the expiry window surface as observation alerts, so the refresh can happen before a deadline.

## What is broken or missing

- For advice, an expired read is already filtered out of `activeAdviceReads`, and the only engine consumer (a sale/contract signalRef) uses delivered signals rather than the retained read; the retained-read expiry therefore mostly affects display and the frost gate. The imagery path has the clearer decision effect.

## Evidence

- Source-verified: `imagery.ts`; `variable-irrigation.ts`; `market-advice.ts`; `registry-work-orders.ts`.
