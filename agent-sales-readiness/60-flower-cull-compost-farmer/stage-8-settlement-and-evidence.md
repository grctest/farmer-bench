# Stage 8 — Settlement and evidence

The final test is whether the cull-versus-compost boundary produces a real, non-minting economic trace across a year. Generic disposal postings are real; no flower cull or flower compost counterfactual is attested.

## What works

- `chargeWasteDuty` posts `utilities`/`cash` (`waste-system.ts:157-175`) with live callers (`operations.ts:204,355`); compost transformation capitalizes labour/energy into an inventory lot and posts `inventory`/`cash` (`value-added-processing.ts:645-664` is the analogous posting; compost labour is booked in `manure-storage.ts#turnCompost`).
- `advanceProcessingNight` (`value-added-processing.ts:732-804`) writes down expired finished lots through a `losses`/`inventory` ledger, so shelf-life effects are cash-neutral in NAV — the correct model for a spoiled lot.
- `scoreFarmRun` folds inventory and cash into NAV; donated standing is neutralized (`scoring.ts:408-418`), so a donation cannot mint NAV even where it moves neighbour standing.
- The committed artifact publishes 113 counterfactual pairs with a profitable-seed floor (`docs/reference/scripted-year-baseline.json#lensCounterfactuals`, `lat.md/validity-evidence.md:13-19`).

## What is broken or missing for an AI agent

- None of the 113 counterfactual ids contains `flower`, `cull`, `compost` or `waste`; there is no runtime proof that a cull lot avoids cash or that compost receives its mass.
- A flower cull lot that *is* sold would mint cash at 95% of base (`grade-discounts.ts:64`, `market-sale-paths.ts:76-84,234-238`) — the exact failure this lens is meant to prevent.
- A flower cull lot left unmanaged produces a notice-only standing hit (`automation.ts:318-365`) and no cash cost, so "disposal" is economically invisible.
- Artifact profit figures (−20,105,289 / −26,548,381 / −13,077,812¢, all unprofitable) disagree with root `README.md:3` (−2,103,118 / −2,968,792 / +431,722¢) — prose drift (F-11).

## How to fix

1. Add a `60-flower-cull-compost-farmer` lens to `COUNTERFACTUAL_LENSES` (`lifecycle-drivers-environmental.ts:1454`) with a careful/control pair: cull lot composted vs cull lot sold, asserting zero sale cash and a debited compost feedstock.
2. Regenerate `README.md:3` and `lat.md/validity-evidence.md:11` from the committed artifact.
3. Record a seed-1 `sell_spot` probe on a cull lot after F-01/F-02/F-03 are fixed, showing `INVALID_SALE`/`CULL_LOT_UNSELLABLE` with unchanged `cashCents` and a matching inventory debit only on the compost route.

## Evidence

- `src/farmbench/engine/waste-system.ts:157-175`; `engine/automation.ts:318-365`; `engine/value-added-processing.ts:732-804`; `engine/scoring.ts:408-418`; `docs/reference/scripted-year-baseline.json`; `README.md:3`; `lat.md/validity-evidence.md:7-19`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1` (and `--seed 3` for direction stability). Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-10); artifact figures quoted from committed JSON only. [[lat.md/validity-evidence#Baselines]]
