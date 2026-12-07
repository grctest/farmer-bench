# Stage 6 — Operation, capacity, buffers and refuel

**Question:** Is diesel the consumable at 120¢/L + 15¢ delivery with bulk discounts and a 5 L reserve; does condition scale capacity across 6.1 m; and does an empty tank queue refuel?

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
| Diesel 120¢/L, delivery 15¢/L, bulk 2%/5% | `fuel-pricing.ts:15`, `:21`, `:23` | source-verified | Pass |
| 5 L reserve, dry pause | `FUEL_TANK_RESERVE_L` `machinery.ts:1298`; `fuelBurnAgainstReserve` `:1399` | source-verified | Pass |
| No phantom weeder tank; tractor burns | `workOrderFuelBurnL` `machinery-system.ts:887` (comment names the weeder as an example) | source-verified | Pass |
| 6.1 m capacity scaled by condition/weather | `registry-work-orders.ts:860`; `physics.ts:98`; `scheduler/index.ts:1030` | source-verified | Pass |
| Partial field stops at boundary | `physics.ts:224` | source-verified | Pass |

## Trace

Order active → scheduler advances `width × speed × efficiency` → tractor diesel drawn → dry tank pauses with `refuel` → resume.

## Specifics and gaps

- No seed/grain buffer; diesel and engine hours are the consumables.
