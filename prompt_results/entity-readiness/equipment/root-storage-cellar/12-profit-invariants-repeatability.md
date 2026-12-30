# 12. Profit, invariants and repeatability

## Verdict: Not verified (source-only)

## Technical support

| Step | Result | Evidence (source-verified) |
|---|---|---|
| Build cost | Live | `rootStoreBuildQuoteCents` (`storage-logistics.ts:325`): 475 c/bu midpoint × cwt→bu at 60 lb/bu ⇒ ~791.7 c per cwt of capacity. 550 cwt store ≈ 435,417 c; auto-create 1,100 cwt ≈ 870,833 c. |
| Loading labour | Absent | No work order / owner hours on `store_root_crop` (**RC-08**). |
| Ventilation | Setting only | `ventilationOn` boolean; no energy charge / equipment model (**RC-01**). |
| Frost protection | Live | `protect_clamp` 1,200 c (`storage.ts:289`); `protect_flood_assets` sandbagging cost only outside an active flood. |
| Repair | Conditional | Cost = `basis × gain / 100`, but reachable only via a once-per-year construct order (**RC-06**). |
| Loss | Live | 1–12 %/30 d (from storability 0.45–0.95) × cellar/clamp/condition/ventilation multipliers, real cwt + valueCents (**RC-01** source of the climate inputs). |
| Grade haircut at sale | Live | `regradedRootGrade` + `rootStorageSettlementDock` cap in `settledLotPriceCents`. |
| Cellar resale | Live | `structureResaleValueAtCondition` × condition; no `costBasisCents` so all proceeds are gain (**RC-07**). |
| Persistence across tick / year boundary | Live (by construction) | `structures` and `storageQuality` persist; `elapsed` computed from `yearIndex*365 + day`; no year-end reset of structures or root quality found. |
| Second-cycle repeatability | Plausibly repeatable | Structures persist; `potato` harvest window Aug 15–Oct 15 and `sugar_beet` Sep 20–Nov 15 recur yearly (`crops/*.json`); no one-shot flag on `store_root_crop`. Not executed. |
| Guard paths fail safely | Mostly | see stage 11; cure and failed-cellar guards absent. |

## Economic result (source arithmetic only, not verified)

- Potato base quote 1,200 c/cwt; 550 cwt/ac → 660,000 c gross per acre. A same-size store costs ≈ 435,417 c (≈ 66 % of gross). Auto-created store (2× lot) ≈ 870,833 c (≈ 132 % of gross). Harvest costs, land, and 1–12 % storage loss are not included here, so single-season potato cellaring at base quotes is marginal-to-negative unless the market price rises into winter enough to cover the capital and loss.
- No fixed seed, ruleset, opening scenario or horizon was executed, so the sign of a real 365-day return remains **unverified**.

## Invariants and scoring checkpoints required for a probe

If an authorized fixed-seed probe is run later, confirm with:
- `runTick` across the year boundary with a stored potato and sugar-beet lot;
- `buildObservation` showing `rootLotQuality`, `rootHolding` and `get_storage_status` rows;
- `postLedgerEntry` shows one build debit and one sale credit;
- `scoreFarmRun` `structures` + `inventory` reflect the cellar and stored cwt;
- `assertStateInvariants` passes after every call (dispatcher post-invoke).

## Findings

- **RC-01**, **RC-02**, **RC-03** (High); **RC-04**–**RC-08** (Medium); **RC-09**–**RC-12** (Low).

## Status

- Evidence class: `source-verified` (including source arithmetic)
- Runtime probe: not performed
- Outcome: technical support partial; economic viability not established
