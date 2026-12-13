# Stage 5 - Budget, labs and use

Winter head-day budget, delayed forage lab results, cover-day readout and feeding the home herd. Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| Exposed | `manage_forage action=budget`, `action=test`, `action=status` on the single entry; `mix_tmr` and `manage_livestock action=feed` are separate registered tools | `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries`; `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`; `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` | source-verified | Pass |
| Budget - validate | Target head-days must be finite, non-negative, a safe integer after flooring and within `MAX_FORAGE_BUDGET_HEAD_DAYS`; otherwise `VALIDATION_ERROR` with the maximum | `src/farmbench/engine/forage.ts#setForageBudget` | source-verified | Pass |
| Budget - persist | Stores `{targetHeadDays, note (500 chars), setYearIndex, setDay}` on the forage seam and returns a closure; a budget whose emergency feed quantity or cost is unsafe is refused before write | `forage.ts#setForageBudget` (`:1409-1434`) | source-verified | Pass |
| Budget - Night | The Night pass applies the budget closure: usable hay/silage inventory counts, a deficit buys emergency hay/silage and posts cost, and a `FORAGE_FEED_COVER_SHORTFALL` notice is filed | `forage.ts#advanceForageNight` (`:856-873`); notice at `:661-676` | source-verified | Pass |
| Cover days | `forageCoverDays` = available home-grown kg / sum(head x per-species daily allowance), rounded to 0.1; returns 0 with no livestock | `forage.ts#forageCoverDays`; `src/farmbench/engine/livestock-nutrition.ts#dailyForageAllowanceKgPerHead` | source-verified | Pass |
| Test - order | Requires an existing non-depleted, held lot; caps pending tests at 24; charges `FORAGE_TEST_COST_CENTS` (4,500) to `crop_protection`; records a turnaround of `FORAGE_TEST_TURNAROUND_DAYS` (3) with a sequence id | `forage.ts#testForageLot`; `src/farmbench/engine/forage-constants.ts#FORAGE_TEST_TURNAROUND_DAYS` | source-verified | Pass |
| Test - resolve | Night resolves only tests whose absolute result day has arrived; RFV = lot quality + seeded noise (bounded); the inventory lot is revalued and stamped `testedRfv`, and the forage lot's `valueCentsPerKg` is updated | `forage.ts#advanceForageNight` (`:814-845`) | source-verified | Pass |
| Test - bounded | Resolved tests leave the seam after resolution, so only pending tests are retained; a repeat order cannot grow history without bound | `forage.ts:868`; `#testForageLot` pending filter | source-verified | Pass |
| Feed use | Herd feed consumption uses the same livestock nutrition path; home-grown hay/silage is consumed from inventory by the living herd | `livestock.ts#livestockToolEntries`; `livestock-nutrition.ts#dailyForageAllowanceKgPerHead` | source-verified | Pass |
| Observable | Status reports cover days and budget; a shortfall notice names the purchased feed and cost | `forage.ts:661-676` | source-verified | Pass |
| Rejections | `NOT_FOUND`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`, `VALIDATION_ERROR` leave state unchanged | `forage.ts:1334-1352,1393-1407` | source-verified | Pass |

## Notes

- The lab result is seeded and delayed, and the caller cannot supply an RFV; revaluation is engine-derived (source-verified).
- `forageCoverDays` is a herd-mix readout, not a stored quantity; with no herd it is 0 even when hay is stored (source-verified), so the persona's "head-day feed budget" is the meaningful cover measure.
