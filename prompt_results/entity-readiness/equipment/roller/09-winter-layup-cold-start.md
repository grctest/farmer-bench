# Stage 9 — Winter lay-up and cold start

**Stage verdict: Fully functional**
**Evidence class: source-verified** (static). No runtime probe was performed; no dispatcher success is claimed.

## Scenario / provenance
Seed / ruleset / opening scenario / horizon: **none used** (source-only). Annual exposure-night arithmetic capped by a published constant; no fixed-seed winter run executed.

## Requirement
`applyMachineLayUp` charges 8500 c and changes stored state blocking mid-winter hitching; `machineColdExposureLossPct` caps 8%/night decaying with exposure; `coldStartFailureRisk` applies 0.25 summer-diesel-in-freeze penalty; lay-up reversal and cold-start retry are real non-destructive transitions.

## Evidence matrix

| Gate | Verdict | Source symbol | Evidence |
|---|---|---|---|
| Lay-up tool + 8500 c | Pass | `machinery-logistics.ts#layUpToolEntry` (1517-1700), `machinery-system.ts#MACHINE_LAY_UP_COST_CENTS=8500` | Explicit codes `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `INSUFFICIENT_FUNDS`, `MACHINE_BUSY`, `ALREADY_LAID_UP`; one `repairs debit / cash credit` of 8500 c via `postLedgerEntry`. |
| Lay-up blocks hitching | Pass | `machine-capability.ts:173-183` (`MACHINE_LAID_UP` / `unlay_machine`), `machineLaidUpForYear` (machinery.ts:733-738) | Laid-up machine refused at binding with enabling tool `unlay_machine`; persisted `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`. |
| Cold exposure ≤8%/night, decay, annual cap | Pass | `machinery.ts#machineColdExposureLossPct` (1615-1632), `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP=6` (1609), `machinery-system.ts#applyMachineColdExposure` (2572-2677) | `min(8, severity×(4+risk×16))`; decay `max(0.1,1/(1+0.25n))`; `exposureCount >= 6` → no further charge; `coldExposureCount` resets per year; notice `MACHINE_COLD_EXPOSURE`. |
| Cold start 0.25 summer-diesel penalty | Pass | `machinery.ts#COLD_START_UPSET_PCT=0.25` (1585), `#coldStartFailureRisk` (1589-1595), `machinery-system.ts:519-523` | `winterDiesel ? 0 : 0.25` when freezing; stamped `coldStartRiskPct`; feeds `machineBreakdownProbability` coldRisk uplift (cap 0.6). |
| Reverse + retry non-destructive | Pass | `machinery-logistics.ts#unLayUpToolEntry` (1751-1850), refuel winter-diesel path (955-1070,1151-1160) | `unlay_machine` clears laid-up stamps after a second 8500 c charge; refuel with `winter` grade clears `coldStartRiskPct`; both validate before writing and return original state on refusal. |

## Complete trace
- **Public tool/action + schema:** `lay_up_machine` (machineId/machine_id, structureId/structure_id, daysUntilFreeze, dry_run), `unlay_machine`, `refuel` with pump grade; read `get_machinery_status` (`coldExposureApplicable`, `winterDiesel`, `coldExposureCount`-derived fields).
- **Registration / availability predicate:** `layUpToolEntry` and `unLayUpToolEntry` in `machinery-logistics.ts` → registry; phase M/A/E; Night `applyMachineLayUp`/`applyMachineColdExposure` gated on `isFreezingSeason`.
- **Handler:** lay-up checks shed coverage/failure/full/cash/busy/catalog then posts and stamps; unlay validates and charges; refuel stamps `winterDiesel` and clears risk.
- **Engine mutation:** `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpStructureId`, `coldExposureCount`, `coldStartRiskPct`, `condition` via `withRecomputedResale`.
- **Scheduler/Night caller:** `createMachinerySystem` Night branch (machinery-system.ts:676-683) runs lay-up, cold exposure, lease repossession; wear pass stamps cold risk on freezing work.
- **Persisted state / invariants:** machine stamps above; ledger once-key on 8500 c posts; invariants post-invoke/tick.
- **Observation / alert:** explicit lay-up codes; `MACHINE_COLD_EXPOSURE` notice; `unlay_machine` enabling tool from `MACHINE_LAID_UP`; status `setupHint` tells tractor-drawn kit to lay up before freeze.
- **Ledger / NAV settlement:** 8500 c lay-up and 8500 c reversal each post once; cold exposure lowers `resaleValueCents` via `withRecomputedResale`, counted in NAV.
- **Exact source symbols:** `engine/machinery.ts#machineColdExposureLossPct`, `#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`, `#coldStartFailureRisk`, `#COLD_START_UPSET_PCT`; `engine/machinery-system.ts#applyMachineLayUp`, `#applyMachineColdExposure`, `#applyMachineColdExposure` annual cap, `#createMachinerySystem`; `tools/registry/machinery-logistics.ts#layUpToolEntry`, `#unLayUpToolEntry`; `engine/scheduler/machine-capability.ts#machineCapabilityVerdict`.

## Resolved since prior audit
- **COMMON-08 (lay-up a silent Night no-op):** resolved — `lay_up_machine` returns explicit `NO_COVERED_STORAGE`/`SHED_FAILED` codes and posts one 8,500 c ledger line; Night `applyMachineLayUp` now actively stamps and posts.
- **ROLL-COLD-CAP (no annual cap on cold-exposure loss):** resolved — `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` is enforced at `machinery-system.ts:2643`; `coldExposureCount` resets each year and decays loss per exposure.

## Findings
None at this stage.

Back to the [pack index](README.md).
