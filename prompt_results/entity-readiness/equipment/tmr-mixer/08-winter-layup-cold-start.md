# Stage 8 — Winter lay-up and cold start

**Stage verdict: Fully functional**

Lay-up is a provider-visible tool with explicit non-destructive codes and one annual 8,500¢ charge; cold exposure is bounded at 8% per night and 6 nights per year; frozen feed is refused in `mix_tmr`. The prior "silent Night lay-up no-op" and "no annual cold cap" gaps are resolved in current source.

## Complete trace

| Element | Current reality | Evidence class / source symbol |
|---|---|---|
| Lay-up tool | `lay_up_machine` (domain `machinery`, phase M/A/E) returns `UNKNOWN_MACHINE`, `ALREADY_LAID_UP`, `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `INSUFFICIENT_FUNDS`, `MACHINE_BUSY`, `PREVIEW_ONLY`; posts one 8,500¢ repairs/cash line and stamps `laidUp`, `layUpStructureId`, `layUpYearIndex`, `layUpThroughYearIndex = year+1`. | source-verified — `tools/registry/machinery-logistics.ts#layUpToolEntry` lines 1517–1679; `engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS = 8_500`. |
| Persist across year | `layUpProtectionActive` uses `layUpYearIndex` or `layUpThroughYearIndex`, so cover survives the year rollover; Night auto-lay-up requires an intact shed (`coveredShedForNightLayUp`). | source-verified — `machinery-system.ts` lines 2388–2440. |
| Cold exposure | `machineColdExposureLossPct = min(8, severity × (4 + coldStartRisk×16))`; `applyMachineColdExposure` decays by `1/(1+0.25n)`, skips an exposed night once `coldExposureCount >= MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP (6)`, posts `MACHINE_COLD_EXPOSURE` notice naming lay-up, and writes condition via `withRecomputedResale`. | source-verified — `engine/machinery.ts#machineColdExposureLossPct`, `#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`; `machinery-system.ts#applyMachineColdExposure` lines 2572–2677. |
| Cold-start risk | `coldStartFailureRisk(winterDiesel, freezing)` = 0 when not freezing, 0 with winter diesel, `COLD_START_UPSET_PCT = 0.25` with summer diesel in a freeze. `coldStartRiskPct` exposed and cleared when the freeze ends. | source-verified — `machinery.ts#coldStartFailureRisk`, `#COLD_START_UPSET_PCT`; `machinery-system.ts#applyMachineColdExposure`. |
| Recovery path | The exposure notice says "lay up before the freeze"; `lay_up_machine` is the enabling action. A cold-start refusal on work orders names `refuel` (`machine-capability.ts#COLD_START_REFUSED`). For the tankless wagon, the cold-start risk is applied through the winter-exposure/condition-loss path rather than a mix-time start failure. | source-verified — `machinery-system.ts` notice line 2673; `machine-capability.ts` lines 270–289. |
| Frozen feed | `mix_tmr` refuses `FEED_FROZEN` (and `FEED_SOAKED`) when declared without `trafficOverride`; forced mixing records the flag on the ration lot. | source-verified — `tools/registry/inputs.ts` lines 913–938, 1110–1111. |

## Evidence matrix

| Claim | Class | Result |
|---|---|---|
| Lay-up charges 8,500¢ and persists off-season across year boundary | source-verified | Pass |
| Cold-start failure 0.25 with summer diesel in freeze | source-verified | Pass |
| Exposure loss capped at 8%/night and 6 nights/year | source-verified | Pass |
| Failed cold start has an actionable recovery | source-verified | Pass (lay-up / refuel; not a mix-time gate for the tankless wagon) |
| Frozen feed cannot be silently mixed | source-verified | Pass |

## Stage findings

- None. (The 6-night annual cap is now applied; the prior finding is resolved below.)

## Resolved since prior audit

- **TMR-COLD-CAP** — resolved: `applyMachineColdExposure` checks `exposureCount >= MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP` (6) before charging, in addition to the 8% per-night `min`. Not re-reported as open.
- **COMMON-08** — resolved: `lay_up_machine` is provider-visible with explicit `NO_COVERED_STORAGE`/`SHED_FAILED` codes and one 8,500¢ ledger line. Verified; not re-reported.

Back to [README index](README.md).
