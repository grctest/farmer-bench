# Stage 5 — Cold chain (partially functional)

Tank warming, graded dump share, notices, paid recovery actions and Night effects are live; collection ignores caller thermometers, but the sale gate clamps the temperature check away.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `manage_dairy action=cool_tank|service_cooler` (`tools/registry/animal-care.ts:1679,1759,1790`); `nextTankTempC` (`dairy-operations.ts:115`), `tankDumpShare` (:317), `tankDumpNotice` (:375), `dairyTankTick` (:343) |
| Reachable | Pass | source-verified | `bind_tank` binds a delivered serviceable bulk-tank machine before cooler actions |
| Executed | Pass | source-verified | `advanceHerdForTick` calls `dairyTankTick`; `cool_tank` paid cool-down to 3 °C; `service_cooler` paid cooler sized to ambient heat |
| Effective | Pass | source-verified | `TANK_TEMP_SAFE_MAX_C=4`, `TANK_TEMP_FULL_DUMP_C=9` (`lat.md/livestock.md`); `tankDumpShare` linear 0→1 between them |
| Observable | Pass | source-verified | `tankDumpNotice` surfaces failed chain; get_dairy_status projects graded dump share |
| Settled | Pass | source-verified | full dump posts `dumpedMilkLossCents` ledger loss (`dairy-operations.ts:~700`) |
| Repeatable | Pass | source-verified | deterministic passive leak + active cooler removal |

## Trace

Passive heat leak raises `tankTempC` per tick; a working cooler removes capacity. `collect` (`tools/livestock/registry-livestock.ts:1276-1295`) reads `herd.tankTempC ?? 3`, reports a caller `tankTempC` in `observedTankTempC`/`ignoredArgs`, and passes the persisted value into `milkAndBlock` (so `TEMPERATURE` can fire). `sell` (`tools/livestock/registry-livestock-sales.ts:741`) computes a head-weighted `milkTankTempC` but passes `Math.min(milkTankTempC, TANK_TEMP_SAFE_MAX_C)` — see MC-01.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Caller temperature ignored at collect | source-verified | `registry-livestock.ts:1280-1295,1644` |
| Sale clamps temperature | source-verified | `registry-livestock-sales.ts:741,773` |

Finding: MC-01. No runtime probe.
