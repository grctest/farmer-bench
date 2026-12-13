# Stage 10 - Byproducts and manure

**Entity:** `feedlot`. **Scenario:** seed `farmer-seed-14`, `realism_v1`, 20 head, 365 days (chosen, not simulated). Source-verified.

**Stage verdict: Partially functional.** Manure accrues at 20 kg/head/day, can be land-applied with winter/setback/capacity gates or removed at a cost, and facility choice affects handling economics; but the catalog manure price has no herd-to-lot sale outlet (FF-F07).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `apply_manure`, `remove_manure`, facility binding at purchase.
| Reachable | PASS | Field + herd + stock; cash for removal.
| Executed | PASS | Tick accrual; application draws down and credits nutrients; removal charges.
| Effective | PASS | Winter ban/frozen/snow, setbacks, acres capacity; facility MMP economics.
| Observable | PASS | Remaining kg, cost, warnings.
| Settled / durable | PASS | `manureKg` persists across ticks/phases.
| Repeatable | PARTIAL | Application/removal repeat; sale does not.

## Trace

| Step | Tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Accrual | engine | every herd tick | `updateLivestock` | `manureKg += 20/4` | `advanceHerdForTick` | `herd.manureKg` | herd detail | none | `livestock-tick.ts` | source-verified |
| Apply | `apply_manure` | manure tool | `applyManure` | herd manure down, field nutrients up | n/a | manure, field | result | none | `tools/registry/manure.ts#applyManure` | source-verified |
| Remove | `remove_manure` | livestock owned | `removeManureLivestock` | manure down, handling cost, care `clean` | n/a | manure, care | kg/cost | contractor_expense/cash | `registry-livestock.ts#removeManureLivestock` | source-verified |
| Facility | `buy_livestock facilityId` | feedlot facilities | `buyLivestock` | `facilityId` | handling economics | `facilityId` | capacity data | none | `registry-livestock-sales.ts#buyLivestock` | source-verified |

## Findings in this stage

- **FF-F07 (Medium)** - `manure` is catalog-priced at 2c/kg but no path converts `herd.manureKg` into a saleable lot; only land application and paid removal exist. Fix and regressions: [findings-and-fixes.md](findings-and-fixes.md#ff-f07).

## Positive evidence

- Manure mass is per head and per quarter-day.
- Confinement-barn vs open-lot facility ids resolve from the catalog and feed the manure-handling economics (AU factor, MMP class), so facility choice is more than a label.
- Application respects the winter ban, frozen ground, snow cover, setbacks and field capacity; unknown distances are non-compliant.

## Negative evidence / gaps

- No manure sale outlet (FF-F07).
- Bedding condition and manure kg are separate, so stale bedding does not become saleable manure.
