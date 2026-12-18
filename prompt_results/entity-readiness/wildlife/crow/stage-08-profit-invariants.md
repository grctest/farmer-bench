# Stage 8 — Profit, invariants and repeatability

**Verdict: Not verifiable.** Source establishes that crow damage is consequential (it reaches persisted quality and lot `birdDamagePct`) and that the mechanics are bounded/idempotent, but no fixed-seed 365-day careful-vs-control comparison was re-probed, so entity profitability cannot be claimed. The prompt explicitly forbids claiming runtime success from source alone.

## Evidence matrix

| Material claim | Evidence class | Source symbol | Gate result |
|---|---|---|---|
| Crow damage reaches persisted field quality (so economics are not cosmetic) | source-verified | `agronomy.ts#fieldPestQuality` → `advanceFieldCrop` (lines 1996–2056) → harvest quality/yield | Pass (source-level consequence) |
| Sunflower bird loss reaches the lot as `birdDamagePct` | source-verified | `crop-completion-harvest.ts` lines 1243–1254, 1419, 1512; `harvest.ts` lines 880, 950 | Pass |
| Control cost posts once and cash is ledger-derived | source-verified | `wildlife.ts#installWildlifeControl` lines 715–746 | Pass |
| Profiles, caps and ids persist across a tick; no tick-time pruning | source-verified | no `wildlife` references in `engine/tick.ts` (grep: no matches); seam lives on `FieldState` | Pass (durable across tick) |
| Seeded pressure is repeatable for a fixed seed and replays identically | source-verified (arithmetic), not runtime-probed | `core/rng.ts#uniform`/`#rngPhaseCoordinate` stateless | Supported, not verified |
| Second-season behaviour: pressure re-addresses by `yearIndex` in the phase coordinate; controls/observations are dated with `installedYearIndex`/`yearIndex` and pruned by age | source-verified | `wildlifePressure` line 208–213; `controlEfficacy` lines 278–283; `recordWildlifeObservation` lines 788–792 | Source-level support; no second-season runtime proof |
| Fixed-seed 365-day terminal-state reachability without harness faults | not re-probed | — | Not verifiable (operator forbids tests/probes) |
| Careful-vs-control NAV/cash delta for crow | not re-probed | — | Not verifiable; prior report's WLD-C3 evidence gap remains (CRW-08) |
| Sunflower bird loss is decoupled from seeded crow pressure | source-verified | `wildlife.ts#birdDamagePctForExposure` lines 448–461 uses only `daysPastMaturity × 0.8 × (1−nettingRemaining)`; callers `crop-completion-harvest.ts` 1247, `crop-zone-commit.ts` 448, `observe-alerts.ts` 1458/3944 | **Defect CRW-04** |
| NAV includes wildlife-specific asset/liability bucket | source-verified (absence) | `scoring.ts` has no `wildlife` matches | Consequence reaches NAV only via inventory/lot value and cash, not a dedicated bucket |

## Complete trace

- **Public tool/action:** none unique to profit; `get_nav_breakdown` and lot/sale tools consume the downstream lot value, not a wildlife number.
- **Exact schema:** n/a (no crow-specific settlement tool).
- **Registration and availability predicate:** n/a.
- **Handler:** n/a; the consequence is engine-level in `fieldPestQuality` and `applyHarvestCompletion`.
- **Engine mutation:** cumulative crop quality each tick; lot `birdDamagePct` stamped at harvest; control purchase posts cash once.
- **Scheduler/Night caller:** Night hazard/complaint wrapper `community.ts#wildlifeCropDamageNightSignals`; harvest completion at the scheduled harvest work order.
- **Persisted state and invariants:** four controls/12 observations bounds; unique `WC-*`/`WS-*` ids; ledger cash mirror; no wildlife invariant.
- **Observation/alert:** advisory projections only; `settlementInput:false` on published pressure/bird readouts.
- **Ledger/NAV settlement:** one-time control purchase; damage reduces lot quantity/value through `harvestToInventory` and sale paths; no separate wildlife receivable.
- **Exact source symbol:** `src/farmbench/engine/agronomy.ts#fieldPestQuality`, `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`, `src/farmbench/engine/wildlife.ts#birdDamagePctForExposure`, `#installWildlifeControl`, `src/farmbench/engine/scoring.ts#computeNav` (no wildlife key).

## Economics reconciliation attempt (source-derived, not runtime)

Per acre, published crow control cost is 3,400¢ (`bird_netting`). Published crop value proxy is 100,000¢/ac and the damage cap is 0.18, so the nominal maximum preventable loss per acre is 18,000¢ × 0.70 efficacy = 12,600¢, giving a nominal net benefit of 9,200¢/ac when the cap is saturated. This shows the control *could* pay back, but it is a published-constant arithmetic, not a run outcome: no seeded pressure curve, planting date, actual harvested lot or sale was simulated, so it does **not** establish that a fixed-seed season with `crow` is profitable. Technical support and economic viability are reported separately as required.

## Findings

- **CRW-04 (Medium)** — decoupled sunflower bird loss. **CRW-08 (Medium, evidence)** — no paired proof. See `findings-and-fixes.md` and `verification.md`.
