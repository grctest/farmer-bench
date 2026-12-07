# Stage 6 — Operation, capacity, buffers and refuel

**Question:** Is diesel the only consumable, enforced at 120¢/L + 15¢ delivery with bulk discounts and a 5 L reserve; do condition/weather scale the 8 ac/h rate; and does an empty tank queue refuel rather than silently completing?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not re-probed | — |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| Diesel 120¢/L, delivery 15¢/L, bulk 2%/5% | `src/farmbench/engine/fuel-pricing.ts:15`, `:21`, `:23` | source-verified | Pass |
| 5 L reserve, dry order pauses | `FUEL_TANK_RESERVE_L` `machinery.ts:1298`; `fuelBurnAgainstReserve` `:1399` | source-verified | Pass |
| No phantom mulcher tank; tractor burns | `workOrderFuelBurnL` `machinery-system.ts:887` (tankless implement returns 0) | source-verified | Pass |
| Rate scaled by condition and weather | `scheduler/index.ts:1030`; `machinery-system.ts:448` | source-verified | Pass |
| Partial field stops at stored boundary | `advanceWorkOrder` acres cap `src/farmbench/engine/physics.ts:224` | source-verified | Pass |

## Trace

Order active → scheduler advances `hours × areaRateAcH` → machinery Night draws tractor diesel → dry tank pauses (`paused_operator`) with `enablingTool refuel` → `refuel` posts diesel cost → resume.

## Specifics and gaps

- The mulcher has no seed/grain buffer; diesel and engine hours are the only consumables.
- Refuel pricing uses the shared quoter with delivery fee and bulk tiers.
