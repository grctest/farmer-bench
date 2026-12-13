# Stage 12 - Profit, invariants and repeatability

**Verdict: economic viability not established; technical support partial.** No 365-day run was made (not authorised).

## Fixed setup (recorded, not run)

seed `42`, ruleset `realism_v1`, opening scenario `standard diversified farm`, horizon `365` days.

## Economic arithmetic (source-derived, cents)

| Item | Per year | Source |
|---|---|---|
| Capital | -2,500,000 once | `automation-profiles.ts:70` |
| Annual maintenance charge | -180,000 | `automation-assets.ts:469-527` |
| Repair if serviced each wear cycle (~100 working nights) | ~-657,000 (3.65 x 180,000) | `automation-assets.ts:249-272, 539-540` |
| Labour upkeep posted (0.5 h/night x 1,800 c/h) | -328,500 | `automation.ts:231-274`; `direct-channels.ts#DIRECT_LABOUR_CENTS_PER_HOUR = 1_800` |
| Labour capacity credit (1.5 h/day x 1,800) | +985,500 of schedulable capacity, not cash | `automation-assets.ts:431-459`; `scheduler/capacity.ts:533-565` |
| Power | fuel only on carried outage nights | `power-system.ts:349-356` |

The capacity credit is not cash and depends on the farm using the freed hours; the cash lines (upkeep + annual + repairs) exceed the notional labour credit once repairs are included. This is a source-arithmetic estimate, not a measured result, and does not establish entity profitability either way.

## Invariants

- `assertStateInvariants` runs after every tick (`src/farmbench/engine/tick.ts:116-118`).
- Asset cap, kind and condition bounds are validated (`src/farmbench/engine/state/invariants-extra.ts:335-345`).
- Cash equals the ledger cash balance (`src/farmbench/engine/state/invariants.ts:218-222`).
- Rules are validated for unique id, known kind, boolean enabled, valid date and bounded trigger (`invariants-advanced-systems.ts#assertAutomation`).
- No invariant ties the ledger `inventory` account to lot values; the feeder's value-conserving lot->reserve move stays inside NAV but is not reconciled to that account (observation only).

## Repeatability

A second season is expected to keep condition, service-due and rule binding (no year reset found, stage 10), but this is not runtime-probed. The weaponised guard paths and a fixed-seed terminal run remain unverified.

## Result separation

- Technical support: **Partially functional** (core loop source-verified; Medium defects AF-M1..AF-M5).
- Economic viability: **Not established**.
