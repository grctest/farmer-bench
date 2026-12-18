# Gate 10 — Repeatable and economical

**Verdict: PARTIAL (technical support) / FAIL (economic within the scored horizon).** No harness
fault is visible in the peach paths, but a peach block cannot be established on the canonical opening
and cannot complete a bearing care cycle inside 730 days.

## Trace tuple

| Field | Detail |
|---|---|
| Public tool/action and schema | All seven mutation tools plus two reads (gate 1). |
| Registration / availability predicate | As gate 1. |
| Handler | `src/farmbench/tools/registry/perennial-blocks.ts`. |
| Engine mutation | Establish/care/harvest/sale/removal (gates 2, 9). |
| Scheduler / Night caller | Frost stamp + structure wear only. |
| Persisted state | Block, structure, lot, ledger. |
| Observation / alert | Gate 6. |
| Recovery action | Gate 7. |
| Buyer / disposal gate | Gate 8. |
| Ledger / NAV settlement | Gate 9. |
| Exact source symbols | `PERENNIAL_PROFILES`, `PERENNIAL_RUN_HORIZON_YEARS`, `harvestBlock`, `perennialBlockFactor`, `perennialBlockView`, `get_perennial_profiles`, `establishBlock`. |
| Evidence class | source-verified; no runtime probe. |

## Technical repeatability

- The paths are pure state transitions with no wall-clock or process state; the RNG draw is seed-addressed.
- The same block can be pruned in successive seasons, thinned in successive years and harvested once per
  year; the guards step forward and never wedge.
- Removal then re-establishment is refused only in the same year; next year it is allowed and the
  field-level stamps prevent a double harvest.
- No harness throw was found in these paths for valid inputs. The invariant module validates the block
  shape (crop id, training system, day 1..365, load 0..100, ≤ 4 history entries), so a malformed block
  fails at the boundary rather than mid-settlement.

## Economic arithmetic (source-derived)

| Quantity | Value |
|---|---|
| Establishment (40 ac, open_center) | 60,000,000¢ |
| Establishment (pergola / spur_pruned / vertical_shoot) | 70,800,000 / 55,200,000 / 63,000,000¢ |
| Opening cash + operating line | 10,000,000 + 5,000,000 = 15,000,000¢ |
| Annual prune / thin | 880,000 / 1,200,000¢ |
| First bearing harvest (age 3, US No. 1) | ≈ 27,510,000¢ |
| Disclosed realizable value at bearing | 40 × 15,000 × 50 = 30,000,000¢ |
| Payback of establishment from perfect harvests | > 2 years *before* biennial off-years and care |

A 365-day run ends at yearIndex 1: zero peach harvests. A 730-day run reaches yearIndex 2 only on its
final day: at most one harvest-and-sale, and no second care cycle. `get_perennial_status` always
flags `paybackBeyondHorizon` for peach because 30,000,000 − 60,000,000 ≤ 0 even at bearing age.

Beyond the benchmark horizon (year 4+), harvest ≈ 27.5M¢ then ≈ 36M¢ per year (age clamp 1.2) while
the structure keeps ≈ 59M¢ salvage and wears only 0.5 points/month. Two bearing years recover the
establishment cost while the capital asset remains, so the multi-year orchard is strongly positive
once bearing, but that scenario lies outside the authorized 365/730 horizon and is reported as an
extension, not a scored result.

## Verdict

- Technical support: **pass** for the implemented paths (no harness fault found).
- Economic: **fail within the scored horizon** (no establishment at opening, no bearing season).
  A multi-year (> 4-year) orchard would be economical, which the horizon cannot observe.
