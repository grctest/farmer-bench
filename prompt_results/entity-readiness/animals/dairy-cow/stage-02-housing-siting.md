# Stage 2 - Housing and siting: best and worst

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Housing cap | `HERD_HOUSING_CAPS.dairy_cow = 40`, live in purchase/tick/welfare | source-verified |
| Tank temperature state | `TANK_TEMP_TARGET_C = 3`, `TANK_TEMP_SAFE_MAX_C = 4`, `TANK_TEMP_FULL_DUMP_C = 9`, `TANK_TEMP_RISE_PER_TICK_C = 3`, recovery 1.5, ambient 20 (`src/farmbench/engine/dairy-operations.ts`) | source-verified |
| Tank advanced each tick | `advanceTankTemperature`-style helper and `tankDumpShare` consumed in `milkAndBlock` (`dairy-operations.ts`) | source-verified |
| Full dump is a loss | `milkAndBlock` refuses `DUMPED` at dumpShare >= 1; `productUnitsPerHead` returns 0 when dump share >= 1 (`livestock-tick-helpers.ts`) | source-verified |
| Welfare | `herdWelfare` reads persisted housing/bedding/health | source-verified |
| Pre-purchase view | tank/stall state is observable through herd/machinery status, but no single pre-purchase brief summarises it | part verified |

## Findings

None new beyond the shared herd abstractions. The 3/4/9C ladder is a real state machine, not an alert.
