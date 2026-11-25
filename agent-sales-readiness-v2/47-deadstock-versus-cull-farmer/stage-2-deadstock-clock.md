# Stage 2 — Deadstock clock

The 24–72 h disposal clock is real and now state-aware in two places, but the only path that actually charges a late-disposal fine at the tool boundary ignores the carcass condition and falls back to the 48 h midpoint.

## What works

- `deadStockConditionSeverity` (`src/farmbench/engine/waste-system.ts:149-167`) maps disease severity (0–1) or a health deficit to a 0–1 condition severity; healthy stock without a recorded condition keeps the 0.5 midpoint (`:162`).
- `deadStockDeadlineHours` (`:167-178`) converts severity into the published 24–72 h window, and `deadStockCompliance` (`:180-187`) tests elapsed hours against it.
- `staleDisposalClock` (`src/farmbench/engine/livestock-husbandry.ts:1094-1113`) calls both with **state-derived** severity from `healthPct`/`diseaseSeverity` (`:1106-1111`), so the nightly compounding path samples the real window.

## What is broken or missing for an AI agent

- **Live disposal fine uses the midpoint.** `disposalClock` (`livestock-husbandry.ts:1002-1054`) accepts `healthPct`, `diseaseSeverity` and `conditionSeverity` inputs and derives severity at `:1035-1042`, but its **only** production caller is `animal-care.ts:381-386`, which passes only `deathOrdinals`, `disposeOrdinals` and `clockOrdinal`. Both optional values are absent, so severity is always 0.5 → exactly 48 h.
- **Observation and enforcement disagree.** `sales.disposal[].deadlineHours` is computed from state-derived severity (`observe-views.ts:581-589`), so a sick carcass may show a 72 h deadline while the fine fires at 48 h.
- **Standard compounding is off.** `advanceDisposalCompounding` returns state unchanged unless `rulesetId==='realism_v1'` or `extendedSystems.enableDisposalCompounding===true` (`livestock-husbandry.ts:1157-1162`); no source assignment of the latter was found. `DISPOSAL_COMPOUND_DEADLINE_DAYS` itself still uses `deadStockDeadlineHours(0.5)` (`:1078`), a documented severe-end constant.

## How to fix

- Pass `healthPct: herd.healthPct` and `diseaseSeverity: herd.disease?.severity` into `disposalClock` at `animal-care.ts:381`, matching `staleDisposalClock`.
- Publish the *enforced* deadline (same helper and inputs) in `sales.disposal` and in the `DISPOSAL_LATE` rejection data.
- Decide product-wise whether `standard` accrues autonomous late-disposal cost; if so, wire `advanceDisposalCompounding` without the early return and add a byte-identical carve-out for the existing flat-fine path ([[lat.md/architecture#Rulesets and comparability]]).

## Evidence

Source-verified: `waste-system.ts:149-187`; `livestock-husbandry.ts:1002-1054,1078,1094-1113,1152-1162`; `animal-care.ts:381-386`; `observe-views.ts:581-589`. Runtime probe unavailable (F-09).
