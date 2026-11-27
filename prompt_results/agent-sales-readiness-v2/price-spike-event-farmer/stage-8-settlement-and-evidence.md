# Stage 8 — Settlement and evidence

A fixed-seed 365-day year must show the bumped price landing in cash/receivables/NAV/standing and a counterfactual proving the spike mattered.

## What works

- `sellSpotLot` (`markets.ts:567-681`) debits cash/receivables, credits `crop_sales`, consumes the lot and posts balanced entries; `recordSaleReputation` (`reputation.ts:154-161`) adjusts standing; NAV reads cash/receivables (`observe.ts:1273`, `scoring.ts#scoreFarmRun`). `[[lat.md/finance#Ledger]]`, `[[lat.md/scoring#NAV and outcomes]]`
- The unit suite proves the price-level mechanic end-to-end at the system level (`tests/unit/engine/p0-markets-core-integrity.test.ts:337-382`), and the baseline verifies real sale cash flows with bidirectionally checked profit flags (`docs/reference/scripted-year-baseline.json:14-74`).

## What is broken or missing for an AI agent

- No `price_spike_response` driver, scenario or counterfactual exists; the scripted driver sells the first harvested lot without watching events (`runner/scripted.ts:685-733`). No published artifact shows the 1.32–1.5× bump reaching cash or NAV.
- Seed 1 is still unprofitable (−470,673c) with one harvested lot (`scripted-year-baseline.json:14-24`); seeds 2–3 are profitable, so v1's blanket unprofitability no longer applies.
- Because the bump is blanket across all crops and can be muted by lot book value (Stages 3, 6), even a correctly timed spike sale may not change NAV predictably.

## How to fix

- Add a `price_spike_response` driver and a labeled counterfactual with a per-crop bump trace (bumped vs control sale price, cash and NAV); publish its seed-1 band, then enforce a calibrated profitability floor.

## Evidence

- `markets.ts:567-681`; `reputation.ts:154-161`; `observe.ts:1273`; `runner/scripted.ts:685-733`; `docs/reference/scripted-year-baseline.json:14-74`; `tests/unit/engine/p0-markets-core-integrity.test.ts:337-382`.
- `[[lat.md/validity-evidence#Baselines]]`; probe unrun (EIO on bun reading `cli/commands/verify-bundle.ts` / `catalog/loader.ts`).
