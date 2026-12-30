# Stage 11 — Profit, invariants and repeatability

**Status:** NOT VERIFIED at runtime (no fixed-seed probe authorized)

## Source-derived reconciliation (no claim of run success)

| Item | Source value | Class |
|---|---|---|
| Starting state | `runTick` (`tick.ts:83`) asserts invariants every tick (`tick.ts:122`); standard four-phase 365-day clock | source-verified |
| Blight state bound | `invariants-sensing-marketing-water.ts:154` `unitInterval(quality.blightPressure)` | source-verified |
| Daily yield effect | `pestQ` includes `potatoBlightQuality(p)` (0.4–1) and disease divisor `1+0.5×infectionPressure` | source-verified |
| Protectant cost | 4,200 ¢/acre via `pestTreatmentChargeCents(profile, acres)` at Night, deduped | source-verified |
| Saved loss (whole-field) | In-window protectant retains `1 − 0.1p`; unsprayed p=1 yields `0.6` value factor and `sample` grade | source-verified |
| Crop value | 550 cwt/ac × 1,200 ¢ = 660,000 ¢/acre; breakeven pressure ≈ 0.018 | source-verified |
| Resistance carryover | `fieldMoaResistanceDetail` accumulates across years in retained work orders; `projectResistanceTrajectory` is advisory | source-verified |
| Second-season state | `state.workOrders` retained; `fieldMoaResistance` reads prior-year orders; no dedicated persisted resistance record (stage 7) | source-verified |
| Settlement/NAV | `scoreFarmRun` (`scoring.ts:1408`) folds `computeNav` and liquidations from the terminal state; lot grade/value carried to sale | source-verified |
| Zoned repeatability | Zoned harvest lacks the protectant settlement (F-01) | source-verified |

## What a fixed-seed probe would have to demonstrate

1. Seed X, standard ruleset, potato field planted in the window (March 25 –
   May 5), run 365 days through `runTick`, `assertStateInvariants` clean.
2. Wet period → `stand.infectionPressure` > 0 → `scout_field` → `spray_field`
   with `fungicide-blight` inside the protectant window → 4,200 ¢/acre posted
   once → harvest lot grade/value meets the in-window rule.
3. Untreated twin field: same seed → `sample` grade and lower value.
4. Year-2 potato on the same field: resistance factor non-zero from year-1
   work orders; invariants still hold.

## Verdict component

- **Technical support:** Partially functional (see stages 1–10).
- **Economic viability:** Not measured; not inferred from generic reference
  profitability or from this source arithmetic.
