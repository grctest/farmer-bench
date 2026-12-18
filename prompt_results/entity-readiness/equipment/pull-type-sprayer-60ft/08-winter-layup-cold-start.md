# Stage 8: Winter lay-up and cold start

**Stage verdict: Fully functional.** Evidence class: **source-verified**. No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `lay_up_machine` (provider-visible, `M/A/E`), `draw_machine_from_layup`, `get_machine_status` |
| Reachable | PASS | covered-shed, cash, busy and duplicate codes; automatic Night lay-up with `NO_COVERED_SHED` notice |
| Executed | PASS | `lay_up_machine` posts one 8,500¢ line and stamps `laidUp`/`sprayerLayUp`; Night `applyMachineLayUp` + `applyMachineColdExposure` |
| Effective | PASS | laid-up sprayer takes zero cold-soak loss and cannot spray; exposed unit loses bounded condition |
| Observable and recoverable | PASS | `NO_COVERED_STORAGE`/`SHED_FAILED`/`SHED_FULL`/`ALREADY_LAID_UP`, `SPRAYER_BOOM_DRAINED`, cold-exposure notice |
| Settled and durable | PASS | condition/resale recomputed via `withRecomputedResale`; protection survives year boundary (`layUpThroughYearIndex`) |
| Repeatable and economical | NOT RE-PROBED | no fixed-seed run |

## Trace

- **Public tool / schema:** `lay_up_machine` (`machinery-logistics.ts#lay_up_machine`, lines 1520–1743) accepts `machineId`, `structureId`, `daysUntilFreeze`, `fuelLitres`, `dry_run`; explicit refusal codes and a `PREVIEW_ONLY` dry run.
- **Registration / availability:** single provider-visible entry; `coveredShedForLayUp` requires an intact shed with floor space; COMMON-08 resolved (no silent Night no-op).
- **Handler / engine:** posts one `repairs`/`cash` 8,500¢ line (`MACHINE_LAY_UP_COST_CENTS` in `machinery-system.ts`, line 2356), stamps `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex = year + 1`, `layUpStructureId`, and `sprayerLayUp` (tank drained / chemicals segregated) when `equipmentId.includes('sprayer')`. If hygiene carries residue, `drainSprayerForLayUp` clears it (`sprayer-hygiene.ts`, 650–692) and `SPRAYER_BOOM_DRAINED` is posted once.
- **Cold start / exposure:** `coldStartFailureRisk` (machinery.ts, 1589–1595) = 0.25 when summer diesel is used in a freeze, 0 with winter diesel; the tractor-fed sprayer uses `sprayerWaterFreezeRisk(freezing) = 0.25` for residual boom water (1604–1606). `machineColdExposureLossPct` caps each night at 8% (1627–1630); `applyMachineColdExposure` (machinery-system.ts, 2572–2677) caps six charged nights per machine-year (`MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6`, line 2643) and skips covered/laid-up units via `layUpCoverActive`. Failed cold start is disclosed via `coldStartRiskPct` and a notice with a lay-up enabling tool.
- **Scheduler/Night:** Night lay-up and cold exposure run at lines 677–678; `applyDeliveryNotices` at 687; maintenance at 673.
- **Persistence/invariants:** lay-up seam, hygiene residue, cold counters; post-invoke invariants.
- **Observation:** cold-exposure comparator notices are labelled advisory (`settlementInput: false`) in `buildObservation`.
- **Settlement:** one 8,500¢ posting; condition loss posted through `withRecomputedResale`; no second charge after year rollover.

## Entity-specific checks

- 8,500¢ lay-up charge, 0.25 cold-start risk with summer diesel, 8%/night and 6-night/year caps all match the prompt; SP16-COLD-CAP resolved.
- Residual chemical/water is handled by a real drain write (`drainSprayerForLayUp`) plus `manage_sprayer clean` cleanout, not silently preserved.
- **Low caveat SP16-DRAIN:** sprayer detection uses `equipmentId.includes('sprayer')` in two sites; correct for `sprayer_pull_60ft` but fragile for a renamed/attachment-based unit.

## Findings

- SP16-DRAIN (Low) — see `findings-and-fixes.md`.

Back to the [pack index](README.md).
