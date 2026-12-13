# Stage 8 - Products and quality grading

**Entity:** `feedlot`. **Scenario:** seed `farmer-seed-14`, `realism_v1`, 20 head, 365 days (chosen, not simulated). Source-verified.

**Stage verdict: Partially functional.** The graded carcass is state-derived with a grass-only ceiling, but the two carcass outlets settle different weights (FF-F03) and the grass-only history can be laundered (FF-F05).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `process_livestock {product: graded-carcass}`, `send_to_processing`, `sell_product`.
| Reachable | PASS | Feedlot herd; readiness gate on the farm outlet; weighed pen on markets.
| Executed | PASS | Head removed, lot/cash created.
| Effective | PARTIAL | Grade from weight share, ration completeness, health, disease; dressing applied only at markets.
| Observable | PASS | Grade, payout basis, processing quality.
| Settled / durable | PASS | Lot and cash persist; late discount once.
| Repeatable | PASS | Further pens.

## Trace

| Step | Tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Grade | processing | feedlot herd | `beefCarcassGradeForHerd` | prime/choice/select/standard from 0.95/0.85/0.7 weight share, ceiling from ration/health/disease | n/a | lot quality | grade | grade multiplier | `livestock-processing.ts#beefCarcassGrade` | source-verified |
| Farm outlet | `process_livestock` | ready | `process_livestock` | lot at **full live lb x 210c** | n/a | lot, herd | result | inventory debit | `tools/registry/animal-care.ts#process_livestock` | source-verified |
| Markets outlet | `send_to_processing` | weighed, slots | markets handler | **live lb x 0.62 x 210c x grade** | n/a | slot ledger | payout basis | cash | `tools/registry/markets.ts` feedlot branch | source-verified |
| Grass cap | grade | feedlot | `evaluateRation('feedlot', components)` | incomplete ration -> standard ceiling | n/a | `feedLot.components` (current only) | grade | multiplier | `livestock-processing.ts#beefCarcassGrade` | source-verified |

## Findings in this stage

- **FF-F03 (High)** - a 650 kg steer is 1,433 lb: markets pays `1,433 * 0.62 * 210 = 186,577c` before grade; `process_livestock` mints `1,433 * 210 = 300,930c` before grade, about 61% more, and skips the weighed-pen requirement. Fix and regressions: [findings-and-fixes.md](findings-and-fixes.md#ff-f03).
- **FF-F05 (Medium)** - `beefCarcassGrade` reads only the current `feedLot.components`; a pen fed hay-only for 170 days and grain on the last day grades as if it were grain-finished. Fix and regressions: [findings-and-fixes.md](findings-and-fixes.md#ff-f05).

## Positive evidence

- Grade is never a caller label: `grade`, `weightKg`, `avgWeightKg` are ignored and the grade is recomputed from persisted herd state at both outlets.
- The grass-only ceiling is live: an incomplete feedlot ration caps the grade at standard, and disease/low health cap it too.
- A higher grade priced through `gradeMultiplier` earns more at the same weight.

## Negative evidence / gaps

- Outlet weight basis differs (FF-F03).
- Ration history is not persisted, only the last mix (FF-F05).
- The markets outlet applies grade and dressing; the farm outlet applies grade at lot sale but no dressing (FF-F03).
