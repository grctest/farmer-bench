# Stage 5: Burn accounting — fuel-logistics farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Verdict
Technical support: **Partially functional** — burn, weight uplift, reserve draw and dry-order pause are live; cost formula differs from purchase.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Work-order burn | `machineFuelBurnL` `machinery.ts:1280`, called `machinery-system.ts:347,739` | source-verified | pass |
| Terrain/weight uplift | `machineWeightFuelUpliftPct` `machinery.ts:1048`, called `machinery-system.ts:787` (live) | source-verified | pass |
| Reserve draw / dry pause | `fuelBurnAgainstReserve` `machinery.ts:1221`, used `machinery-system.ts:359`; stall notice `:1423-1434` | source-verified | pass |
| No-fuel-tank machines | refuel rejects null catalog capacity `machinery-logistics.ts:542-560` (`POWER_UNIT_REQUIRED`); scheduler regime posting requires `machine.fuelTankL!==undefined` `scheduler/index.ts:1707-1713` | source-verified | pass |
| Ledger cost | `postWorkOrderCosts` `scheduler/index.ts:1691+` posts fuel/repair/cash or inventory | source-verified | pass |
| Price parity | uses `DIESEL_PRICE_CENTS_PER_L*shock` `:1711` vs purchase quote `dieselQuoteCentsPerL`+`fuelDeliveryCostCents` | source-verified | gap (F1) |

## Complete trace
- **Engine**: `createMachinerySystem.run` burn path; scheduler `postWorkOrderCosts` called at `scheduler/index.ts:2107`.
- **Invariants**: `assertStateInvariants` with fuel state checks.
