# Stage 10 - Byproducts and manure

**Entity:** `broiler`. **Scenario:** seed `farmer-seed-12`, `realism_v1`, 300 chicks, 365 days (chosen, not simulated). Source-verified.

**Stage verdict: Partially functional.** Manure accrues per head per tick and can be land-applied with setback/capacity rules or removed at a cost, but the catalog manure price has no herd-to-lot sale outlet (B-F07).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `apply_manure`, `remove_manure`. |
| Reachable | PASS | Field + herd + manure stock; cash for removal.
| Executed | PASS | Tick accrues `herd.manureKg`; application draws it down and credits field nutrients; removal charges handling.
| Effective | PASS | Winter ban, frozen ground, snow, setbacks, acres capacity.
| Observable | PASS | Remaining kg, cost, warnings.
| Settled / durable | PASS | `manureKg` persists across ticks/phases.
| Repeatable | PARTIAL | Application/removal repeat; sale does not exist.

## Trace

| Step | Tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Accrual | engine | every herd tick | `updateLivestock` | `manureKg += 0.03/4` per head | `advanceHerdForTick` | `herd.manureKg` | herd detail | none | `livestock-tick.ts` | source-verified |
| Apply | `apply_manure {fieldId,herdId,manureKg,acres,applicationMethod}` | manure tool | `applyManure` | herd manure down, field nutrients up | n/a | manure, field nutrients | result | none | `tools/registry/manure.ts#applyManure` | source-verified |
| Remove | `remove_manure` | livestock owned | `removeManureLivestock` | manure down, handling posted | n/a | manure, care | kg/cost | contractor_expense/cash | `registry-livestock.ts#removeManureLivestock` | source-verified |
| Facility | `buy_livestock facilityId` | catalog facility for species | `buyLivestock` | binds `facilityId`, checks design capacity | manure handling economics | `herd.facilityId` | capacity data | none | `registry-livestock-sales.ts#buyLivestock` | source-verified |

## Findings in this stage

- **B-F07 (Medium)** - the catalog prices `manure` at 2c/kg but no path converts `herd.manureKg` to a saleable lot; only land application and paid removal exist. Fix and regressions: [findings-and-fixes.md](findings-and-fixes.md#b-f07).

## Positive evidence

- Manure mass is per head and per quarter-day, so it scales with batch size rather than being a flat constant.
- Bedding and manure stay distinct: litter condition is separate from `manureKg`, and stale bedding cannot be booked as manure.
- Application is gated by winter/frozen ground/snow and setbacks; an unknown distance is not treated as compliant.

## Negative evidence / gaps

- No manure sale outlet (B-F07).
- The nightly per-head handling wage is posted only for swine; broiler handling is charged on explicit removal.
