# Stage 2 — Housing, siting and bulk tank

**Verdict: Mostly functional.** Freestall/parlor capacity and tank temperature are persisted and advanced; full-dump is a real loss. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `HERD_HOUSING_CAPS.dairy_cow = 40` | `src/farmbench/engine/livestock-constants.ts:50-59` | source-verified |
| Tank target 3°C, safe max 4°C, full dump 9°C, failure rise +3°C/tick | `src/farmbench/engine/dairy-operations.ts:93-107` | source-verified |
| `tankCoolingOk`, `tankDumpShare`, `nextTankTempC` | `dairy-operations.ts:85`, `:317`, `:115` | source-verified |
| Night tank advance in tick | `src/farmbench/engine/livestock-tick.ts:1181-1188` | source-verified |
| Welfare reads housing/density/SCC/care | `src/farmbench/engine/livestock-welfare.ts:88-219` | source-verified |
| Full-dump loss booked through ledger | `dairy-operations.ts:691-718` (`dumpedMilkLossCents`) | source-verified |

## Full trace

- **Public tool / exact schema.** `housing`/`housingId` on buy; `manage_dairy action=cool_tank` and tank-check care task.
- **Handler / engine mutation.** Tank state persists `tankTempC`; `nextTankTempC` blends passive leak/failure rise/cooler capacity; `tankDumpShare` determines dumped fraction.
- **Night caller.** `advanceHerdForTick` advances tank and posts dump loss.
- **State + invariants.** `herd.tankTempC`, `bulkTankUsedL`, `scc`, housing; invariants bound temperature/tank fields.
- **Observation / alert.** `observe-alerts.ts:1248-1320` warns when tank >3°C and names `manage_dairy action=cool_tank`.
- **Ledger / NAV.** `dumpedMilkLossCents` posts a real foregone-sale loss, not a cosmetic notice.
- **Exact source symbols.** `tankCoolingOk` `dairy-operations.ts:85`; `TANK_TEMP_FULL_DUMP_C` `:97`; `nextTankTempC` `:115`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Pre-purchase tank/stall disclosure is via herd status/observation, not a dedicated pre-buy brief — DC-05 (Medium).
- Overcrowding beyond 40 is refused at purchase (`registry-livestock-sales.ts:1472-1485`). Pass.
