# Stage 10 - Byproducts and manure

**Entity:** `beef_cow_calf`. **Scenario:** seed `farmer-seed-13`, `realism_v1`, 6 cows, 365 days (chosen, not simulated). Source-verified.

**Stage verdict: Partially functional.** At 25 kg/head/day manure accrues and can be applied to land with winter/setback/capacity rules or removed at a cost, and it persists across phases; but the catalog manure price has no herd-to-lot sale outlet (C-F06).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `apply_manure`, `remove_manure`. |
| Reachable | PASS | Field + herd + manure stock; cash for removal. |
| Executed | PASS | Tick accrues `manureKg`; application credits field nutrients; removal charges.
| Effective | PASS | Winter ban, frozen ground, snow, setbacks, acres capacity.
| Observable | PASS | Remaining kg, cost, warnings.
| Settled / durable | PASS | Manure persists across ticks/phases.
| Repeatable | PARTIAL | Application/removal repeat; sale does not.

## Trace

| Step | Tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Accrual | engine | every herd tick | `updateLivestock` | `manureKg += 25/4` per head | `advanceHerdForTick` | `herd.manureKg` | herd detail | none | `livestock-tick.ts` | source-verified |
| Apply | `apply_manure` | manure tool | `applyManure` | herd manure down, field nutrients up | n/a | manure, field | result | none | `tools/registry/manure.ts#applyManure` | source-verified |
| Remove | `remove_manure` | livestock owned | `removeManureLivestock` | manure down, handling cost | n/a | manure, care | kg/cost | contractor_expense/cash | `registry-livestock.ts#removeManureLivestock` | source-verified |

## Findings in this stage

- **C-F06 (Medium)** - the catalog prices `manure` at 2c/kg but no path turns `herd.manureKg` into a saleable lot; only land application and paid removal exist. Fix and regressions: [findings-and-fixes.md](findings-and-fixes.md#c-f06).

## Positive evidence

- 25 kg/head/day is the catalog figure and is accrued per quarter-day, not once.
- Bedding and manure are separate flows; a stalled litter does not become saleable manure.
- Setbacks to water/well/house and winter conditions are enforced, with unknown distances treated as non-compliant.

## Negative evidence / gaps

- No manure sale outlet (C-F06).
- Manure from a confined hay-barn period and pasture deposition share one `manureKg` field; there is no separate deposition-vs-captured distinction.
