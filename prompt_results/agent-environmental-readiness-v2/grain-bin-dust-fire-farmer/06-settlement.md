# 06 — Settlement

## Scope

Are smoke-damaged grades and spoilage reflected in delivered bushels and revenue?

## Mechanics (source-verified)

- `src/farmbench/tools/registry/markets-tool-sell-spot.ts` calls
  `settlementGradeCapForLot` (`src/farmbench/engine/crop-quality.ts`, line 2877) with the
  profile-aware mycotoxin risk and the `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` (50). The cap only
  downgrades to `sample` when the sample ceiling is *worse* than the persisted grade, so a
  `smoke_damaged` (0.35) lot is not overwritten by `sample` (0.15) — that is the
  "single discount authority" fix.
- `sell_spot` scales moisture (`scaleShrinkQuantity`), charges the elevator drying fee for wet
  grain, and prices `grade` through the canonical `GRADE_DISCOUNTS`
  (`src/farmbench/engine/grade-discounts.ts`): `smoke_damaged: 0.35`, `sample: 0.15`.
- The `sell_spot` result publishes `grade`, `mycotoxinRisk`, `mycotoxinSuspect`,
  `grossQuantity`, `paidQuantity`, `scaleShrinkQuantity`, `grossRevenueCents`,
  `dryingFeeCents`, `netRevenueCents` — the settlement is observable, not advisory.

## Runtime probe

`probes/probe-settlement.seed1.ts` (seed 1, day 300 evening, 1,000 bu corn, 460 c/bu market
quote) — output `probes/probe-settlement.seed1.out`.

| Lot | `grade` | `mycotoxinRisk` | `paidQuantity` | effective c/bu | drying fee | `netRevenueCents` |
|---|---|---|---|---|---|---|
| sound US No. 1, 14% | `US No. 1` | 0 | 1000 | 460 | 0 | 458,850 |
| `smoke_damaged`, 14% | `smoke_damaged` | 0 | 1000 | 299 (460×0.65) | 0 | 298,252 |
| 22%, 60 wet h | `sample` | 96 | 905.5 (94.5 shrink) | 391 (460×0.85) | 42,000 | 311,250 |
| `smoke_damaged` + 22%, 60 wet h | `smoke_damaged` | 96 | 905.5 | 299 | 42,000 | 311,292 |
| `smoke_damaged` after 15-night spoilage (634 bu), 135 wet h | `smoke_damaged` | 100 | 574.087 (59.913 shrink) | 299 | 26,628 | 197,358 |

## Findings

- **Smoke damage reaches cash.** A `smoke_damaged` lot pays 299 c/bu vs 460 c/bu for a sound
  lot (35% haircut); it is never quietly upgraded to `sample` (0.15) when it also crosses the
  mycotoxin threshold — the persisted-grade comparison in `settlementGradeCapForLot` keeps the
  worse grade. The probe confirms `grade: "smoke_damaged"` and `effectivePriceCentsPerUnit: 299`
  at `mycotoxinRisk: 96`, `mycotoxinSuspect: true`.
- **Spoilage reaches delivered bushels.** The 634 bu remaining after 15 nights delivered only
  574.087 paid bu after the 22% moisture scale shrink and paid 197,358c (with a 26,628c drying
  fee) rather than the 458,850c a sound 1,000 bu lot fetched.
- **Settlement is honest about what it does.** No caller-supplied grade or price overrides the
  result (the sale path enforces `effectiveGradeForLot` / engine quote), and the response
  carries delivered quantity, shrink, fees and grade for the agent to audit.

## Verdict for this stage

**Working.** Smoke-damaged grades, sample-grade mycotoxin suspicion and wet spoilage all reach
delivered bushels and net revenue; the 0.35 smoke haircut and 0.15 sample cap are applied
through one canonical table.

