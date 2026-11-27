# Stage 8 — Settlement and evidence

The final test is whether recurring florist contract premium, identity and shortfall land in cash, receivables, NAV or buyer standing across a full year. The analogue cash paths are real; the flower contract cannot be created or attested.

## What works

- `settle_specialty_contract` computes `amount` through `contractSettlementCents` and `ipSettlementCents` through `identityPreservedSettlementCents`, nets oversupply discount and posts to cash (`markets-specialty.ts:1214-1260`), with caller price aliases reported (`:1203-1242`).
- `settledLotPriceCents` (`market-sale-paths.ts:123-208`) keeps the booked value as a cost basis below the graded engine quote, so a lot cannot settle above the quote.
- Forward shortfall and missed-window penalties are real ledger postings with standing markers (`marketing-contracts.ts:1178-1250`, `market-system.ts:736-800`).
- The committed artifact publishes 113 counterfactuals, including `39-specialty-contract-farmer` (`docs/reference/scripted-year-baseline.json#lensCounterfactuals`), proving the analogue seam.

## What is broken or missing for an AI agent

- No florist programme, variety id or bunch contract can be created, so the persona's premium cannot reach cash at all.
- No `lensCounterfactuals` id contains `florist`, `flower` or `contract-flower`; the published specialty lens does not cover this seam.
- The within-band caller discount (`markets-specialty.ts:1206-1213`) means even an analogue counterfactual could be shifted by a caller, weakening the "caller marks ignored" claim.
- Artifact figures (−20,105,289 / −26,548,381 / −13,077,812¢, all unprofitable) disagree with root `README.md:3` (−2,103,118 / −2,968,792 / +431,722¢) — prose drift (F-10).

## How to fix

1. Add a `62-flower-specialty-contract-farmer` lens to `COUNTERFACTUAL_LENSES` (`lifecycle-drivers-environmental.ts:1454`) with careful/control arms differing in variety identity and slot fulfilment, asserting a positive cash delta.
2. Remove the caller-controlled discount (F-03) so the counterfactual isolates filed terms.
3. Regenerate `README.md:3` and `lat.md/validity-evidence.md:11` from the artifact.

## Evidence

- `src/farmbench/tools/registry/markets-specialty.ts:1203-1260`; `engine/market-sale-paths.ts:123-208`; `engine/marketing-contracts.ts:1178-1250`; `docs/reference/scripted-year-baseline.json`; `README.md:3`; `lat.md/validity-evidence.md:7-19`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1` (and `--seed 3`). Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-10); artifact figures quoted from committed JSON only. [[lat.md/validity-evidence#Baselines]]
