# Stage 13 — Profit, invariants and repeatability

**Verdict: Not verified** (source-verified reconciliation only; no fixed-seed run).

## Evidence matrix

| Gate | What was verified | Source symbol | Evidence |
|---|---|---|---|
| Exposed | Seed cost (`seed-potato` 28¢/lb at 2,200 lb/ac), fertilizer prices, `fungicide-blight` 4,800¢/L, root storage structure costs, forward/specialty contract tools, `get_nav_breakdown`/`get_financial_report` | `src/farmbench/catalog/data/products/seed.json:182`; `crop_protection.json:46`; `src/farmbench/tools/registry/observability.ts` | source-verified |
| Executed | All potato costs flow through `postLedgerEntry`: seed purchase, fertilizer, labour, fuel, machinery, storage build, drying/curing-independent custom work, freight | `src/farmbench/engine/ledger.ts#postLedgerEntry:150`; `src/farmbench/engine/crop-operations.ts` | source-verified |
| Effective | Revenue path: `harvestToInventory` value → `settledLotPriceCents` (grade discount, storage dock, contract factor) → cash on sale; receivables/pending contracts settle through the same ledger | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents:645`; `src/farmbench/engine/harvest.ts#harvestToInventory:828` | source-verified |
| Effective | Inventory and NAV: lots persist in `state.inventory` and subscribe to NAV/scoring; `scoreFarmRun` includes inventory and cash; `assertStateInvariants` runs each tick | `src/farmbench/engine/scoring.ts#scoreFarmRun:1408`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants:256`; `src/farmbench/engine/tick.ts#runTick:83` | source-verified |
| Observable | `buildObservation` publishes the field/crop/quality/economic view after each tick | `src/farmbench/engine/observe.ts#buildObservation:5509` | source-verified |
| Repeatable | Rotation memory, mandatory plow, pathogen pressure and storage record are persisted per field/lot; a second potato season must pass the plow gate and be priced under the 3-year rotation pressure | `src/farmbench/engine/field-history.ts`; `src/farmbench/engine/crop-quality.ts:680,1778` | source-verified |

## Reconciliation notes (paper arithmetic, not realised profit)

The prompt's reference gross is `550 cwt/ac × 1,200¢/cwt = 660,000¢/ac` (before grade haircut, value factor, storage dock and contract factor). Source-derived arithmetic shows how the realised figure can be far lower:

- Harvest value factor: `quality.valueFactor = clamp(0.75 + storability×0.25, 0.8, 1)`; a poor cure (storability 0.55) gives ~0.89.
- Grade: US No. 2 → 0.98× quote; sample → 0.85× quote; blight/unsprayed/in-window rules may force `US No. 2` or `sample`.
- Contract: harvest value uses `contractFactor 0.8` without a signed contract, but the sale path hard-refuses (`NO_CONTRACT_CODE`) even though the guide promises the 0.8× fallback (F-01).
- Storage: nightly loss 1–12%/30 days, plus `rootStorageSettlementDock` (up to 60% cap) from rot/clamp; a 13–16 °C cure can push cellar rot to tens of percent (F-02).
- Mandatory plow: `PLOW_REQUIRED` blocks the following potato planting until a till pass completes, so a second season incurs a till cost (and a failed rotation interval penalty in yield/quality).
- Plow/rotation/pathogen pressure persists beyond one year, so a second season is not a repeat of the first.

These are source-derived properties, not a profitability result. No fixed-seed 365-day dispatcher probe was run (no operator authorization); therefore neither technical terminal-state support nor economic viability is claimed.

## Guard paths (source-verified, not runtime-probed)

- Late planting: day-140 void factor 0.7 (`FINAL_PLANTING_VOID_FACTOR`).
- Blight harvest: unsprayed ≥0.55 pressure → `sample`; ≥0.3 → `US No. 2`.
- No cure / warm cellar: storability already low; warm holding raises rot share and dock; no cure clock exists to signal readiness.
- No contract: sale refuses with `NO_CONTRACT_CODE`; harvest books a 0.8× book value (contradiction, F-01).
- Rejected harvest: completion re-checks preconditions and does not mint a lot.

## Relevant findings

- F-01 (High), F-02 (High), F-03 (Medium), F-04 (Medium), F-05 (Medium), F-06 (Medium), F-07 (Low), F-08 (Low).
