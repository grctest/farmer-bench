# Stage 8 — Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed year for `fertilizer-p2o5 / fertilizer-k2o` through purchase and application cost against the yield/quality gained, repeat a second season to prove state persistence and `assertStateInvariants` holds, and report technical support and economics separately.

## Fixed context

- Seed: `p2o5-k2o-audit-20261229`
- Ruleset: default `standard`
- Opening: default `createRun` opening state
- Horizon: 365 days (1 crop year); second-year repeat path assessed from source
- Runtime probe: **not run** (no operator authorization)

## Evidence matrix

| Requirement | Source path | Finding | Evidence |
|---|---|---|---|
| Purchase cost once | `placeInputOrder` posts cash → prepaid; `deliverDueInputOrders` posts prepaid → inventory; `applyFertilizerWorkOrder` posts inventory → fertilizer | One cash debit at order, one inventory asset, one expense on application; no double post. | `source-verified` |
| Application consumes inventory once | `applyFertilizerWorkOrder` → `consumeFertilizerInventory` | Consumes oldest matching `unit === 'lb'` lots and expenses their recorded `valueCents`; throws if reservation is short. | `source-verified` |
| Ledger / NAV | `postLedgerEntry`, `collectRawSums`, `environmentalQualityBreakdown`, `scoreFarmRun` | Inventory lot value is a NAV asset until applied; `fertilizer` account debit records the expense; soil P/K feed a `soilQualityCents` bucket (`SOIL_QUALITY_CENTS_PER_ACRE = 8,000`, P ref 38, K ref 200 kg/ha). | `source-verified` |
| Harvest removal | `cropNutrientRemovalKgHa` / `NUTRIENT_REMOVALS` | Corn removes 0.40 lb P₂O₅ and 0.30 lb K₂O per bushel (rounded per prompt); soil pools persistent. | `source-verified` |
| Invariants | `assertStateInvariants` via `runTick` (default `validate: true`) and dispatcher after each mutation | Checks soil pools, fertilizer reservation ≤ inventory, completed fertilizer `lastProgressTick`, and the work-order effect shape. | `source-verified` |
| Repeatability | Year rollover advances `yearIndex` without resetting `field.soil`; soil P/K persist into the next season; work orders remain with prior-year timestamps. | A second season can apply again onto the persisted pool; no season-reset is evident in the soil path. | `source-verified` (by absence of reset; not runtime-probed) |
| Economics | `nutrientCalibrationHooks` (provisional), `deferredNutrientGuidance` (no price-ratio P/K table), fixed-seed run absent | Cannot establish entity profitability from source alone. | `source-verified` for the absence; economics **not evidenced** |

## Source-derived cost reconciliation (illustrative, not a run result)

- `fertilizer-p2o5` catalog base 60 cents/lb; `fertilizer-k2o` 55 cents/lb.
- `coop_standard` bulk tier: ≥50 units → 10% discount (1,000 basis points); ≥25 → 7%; ≥10 → 4%.
- Example: 100 acres at 100 lb/ac P₂O₅ = 10,000 lb. Gross 10,000 × $0.60 = $6,000; 10% tier discount = $600; cost **$5,400** (if supplier standing is neutral; state-derived quote may shift via macro/shock and supplier standing).
- Physical effect: 100 lb/ac P₂O₅ → 100 × 1.12085 × 0.4364 ≈ **48.9 kg elemental P/ha**; corn at 200 bu/ac has a potential P uptake ≈ 48.4 kg/ha and removal ≈ 35.7 kg P/ha (80 lb P₂O₅/ac). So one 100 lb/ac pass can cover both removal and soil build-up.
- K: 100 lb K₂O/ac → 100 × 1.12085 × 0.8301 ≈ **93.0 kg elemental K/ha**; corn potential K uptake ≈ 326 kg/ha and removal ≈ 27.9 kg/ha (60 lb K₂O/ac). This implies a higher K build-up rate is needed to reach sufficiency 1.
- Soil-quality NAV effect: `soilQualityFactor` uses ratios vs P 38 / K 200 kg/ha, clamped to 1.1, priced at $80/ac; this is a NAV credit, not a cash receipt.

## What is and is not established

- **Technical support:** the purchase → delivery → application → soil → yield/quality → ledger/NAV → invariant chain is source-wired and persists across ticks; state invariant containment is credible. It is not runtime-probed, and the partial mechanics in findings PK-01–PK-08 remain.
- **Economic viability:** **not evidenced**. There is no calibrated P/K rate-response curve, and no fixed-seed 365-day run was executed. Do not claim entity profitability from reference prices or from one seed.

## Stage verdict

- Evidence class: `source-verified`; no runtime-probed result.
- Outcome: **Partial / economic result not evidenced** — technical loop present; profit cannot be concluded without an authorized fixed-seed run and calibration.

