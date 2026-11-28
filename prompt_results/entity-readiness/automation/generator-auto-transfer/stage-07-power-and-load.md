# Stage 7 — Power and load (`generator_auto_transfer`)

**Stage verdict:** partial — see findings. Evidence class for every row below: source-verified unless stated.

## Evidence matrix

| Claim | Source symbol | Evidence | Status |
| --- | --- | --- | --- |
| Rated load 0 kW from profile | automation-profiles.ts#AUTOMATION_ASSET_PROFILES | source-verified | pass |
| powerAvailable gates rule execution | automation.ts#runNightAutomations (lines 547, 601) | source-verified | pass |
| automationLoadWithinBackup checks generatorKw >= load when grid down | automation-assets.ts#automationLoadWithinBackup | source-verified | pass |
| outage response tool and low-reserve alert | operations.ts#report_grid_outage / #get_power_status | source-verified | pass |

## Complete trace

- **Load:** `automationLoadKw` sums `powerKw` of serviced assets; this one contributes 0 kW. `automationLoadWithinBackup` returns true on grid, else `generatorKw >= automationLoadKw`. [source-verified]
- **Power gate:** `powerAvailable` returns true when the power seam is absent or grid is up; on outage it needs `generatorUsable` and generator capacity >= `installedAutomationLoadKw`. `runNightAutomations` records `power_unavailable` and names `buy_automation` / refuel. [source-verified]
- **Outage:** `report_grid_outage` validates 1..30 days (`MAX_OUTAGE_DAYS`), sets `gridUp:false`; `advancePowerNight` burns `generatorNightFuelLitres` and posts fuel on carried nights. [source-verified]
- **Observation:** `get_power_status` exposes grid, kW, fuel, autoTransfer, switch condition, `lowReserveAlert` (`GENERATOR_LOW_RESERVE_NIGHTS = 2`, `lowGeneratorReserveAlert` now has live callers) and a surplus preview. [source-verified]
- **Schema note:** `generatedKwh` is read by the handler but absent from the generated provider schema (finding A-F1). [source-verified]

## Findings on this stage

**A-F1 — [Low] get_power_status exported schema omits generatedKwh**

**Evidence (source-verified).** `operations.ts#get_power_status` reads `generatedKwh` (line 1004); the generated closed schema comes from `TOOL_ARG_KEYS_BY_NAME["get_power_status"]` = `["action"]` plus `COMMON_TOOL_ARG_KEYS`, neither of which contains `generatedKwh` (it is only in `ALL_TOOL_ARG_KEYS`, line 662). A schema-following provider cannot pass the surplus-preview argument although dispatch validation accepts it.

**Exact fix.** Add `generatedKwh` to the `get_power_status` row of `input-schema-fallbacks.json` (or call `schemaWithExtraArgs("get_power_status","operations",{generatedKwh:{type:"number",minimum:0}})` in `operations.ts`).

**Regression — positive.** A provider calls `get_power_status` with `{generatedKwh:100}` and receives a `standaloneSurplus` quote backed by `standalonePowerSurplusKwh`.

**Regression — negative.** An unknown key such as `generatedKwhbogus` is rejected at the closed-schema boundary with VALIDATION_ERROR.


## Evidence accounting

- Source-verified: direct reads of `src/farmbench/**` and `lat.md/**` on the current tree.
- Runtime-probed: none (no dispatcher probe authorized).
- Committed-artifact: `CHANGELOG.md` remediation entries are dated context only.
- Historical: prior audit labels were formed only after this source trace; stale claims are listed in `verification.md`.
