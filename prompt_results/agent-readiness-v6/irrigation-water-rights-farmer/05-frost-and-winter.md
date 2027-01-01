# Stage 5 — Frost and winter

> **Audit snapshot (2026-12-29).** This document preserves the original audit evidence.
> Remediation status for IRR-01..IRR-11 is in [findings-and-fixes.md](findings-and-fixes.md)
> (§ Implementation status) and [verification.md](verification.md).

**Scope:** `manage_water_ops` (`M/A/E`, `frost`/`pivot`/`outlet`/`status`),
`winterise_irrigation` (`M/A/E`), and `plant_field` (`*`) frost gates/overrides.

**Frame:** seed not executed (static audit; no dispatcher probe); ruleset `realism_v1`;
difficulty `standard`; opening = default `buildStartingState` (40-ac `home_place_40` lease,
field `F-001` with two opening strip zones + `gridRef`); horizon 365 days.

## Evidence matrix

| Capability | Public tool/action & schema | Registration & availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state + invariants | Observation / alert | Ledger / NAV | Exact symbols | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Frost arm | `manage_water_ops action:frost`; `waterOpsInputSchema` (`action`/`verb` enum, `fieldId`, `targetDay/target_day`, `forecastMinC/forecast_min_c`) | `waterOpsToolEntries` order 105.1, domain `water`, phase `M/A/E` | `manage_water_ops` → `frostProtectionEligibility` → `armFrostProtection` | validates `targetDay` in `[clock.day, 365]`; eligibility by crop hardiness and forecast (or explicit `forecastMinC`); caps 4 pending arms/night, 24 retained records, cash check, `ALREADY_CONTAINED` | `advanceWaterOpsNight` (called from `labor-system.ts#runNightDomainPasses`) resolves arms due on the current ordinal against actual `dailyWeather(seed, targetDay).tMinC` via `frostProtectionOutcome` | writes `extendedSystems.waterOps.frostArms[]` (`resolved` flag), `field.frostGuardOrdinal` (= target ordinal) and `field.frostGuardSurvivalFactor`; `frostGuardActiveOn` only honours the previous-night guard | returns `{ id, costCents, targetDay, capacityUsed, capacity, forecastMinC }`; Night emits `FROST_PROTECTION_RESULT` notice | debit `crop_protection`, credit `cash`, 18,000 c per arm | `src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries`; `src/farmbench/engine/water-operations.ts#armFrostProtection`, `#advanceWaterOpsNight`; `src/farmbench/engine/water-rights.ts#frostProtectionEligibility`, `#frostProtectionOutcome`, `#frostGuardActiveOn` | source-verified |
| Pivot service | `manage_water_ops action:pivot` | same entry | `servicePivot` | refuses dryland (`NO_IRRIGATION_SYSTEM`), `ALREADY_CONTAINED` at 100, charges 6,000 c; sets `pivotUniformityPct` to 95 (unmetered) or min(100, current + 8) | none | writes `field.pivotUniformityPct`; past the day-280 deadline the response adds `winterisation` warning + `enablingTool: winterise_irrigation` (service does **not** winterise) | returns `{ id, costCents, ...overdue }` | debit `repairs`, credit `cash` | `src/farmbench/engine/water-operations.ts#servicePivot`, `#PIVOT_SERVICE_GAIN`, `#PIVOT_SERVICE_COST_CENTS` | source-verified |
| Drainage outlet | `manage_water_ops action:outlet` (`mode: free|controlled`), `action: block|unblock` | same entry | `setDrainageOutlet`, `setDrainageBlocked` | requires installed tile (`NOT_FOUND` + `enablingTool: install_tile`); writes `field.drainage.outletControl` + `outletSetDay`, or `setOutletBlocked` | `controlledDrainageRetention` consumed in `agronomy-field-weather.ts` | writes `field.drainage`; `assertInfrastructureState`/tile invariants unchanged | response echoes `mode` or `outletBlocked` + flip enablingTool | none | `src/farmbench/engine/water-operations.ts#setDrainageOutlet`, `#setDrainageBlocked`, `#controlledDrainageRetention` | source-verified |
| Water-ops status | `manage_water_ops action:status` | same entry | inline | reads `waterOpsFor`, `frostArmCapacity`, guards, pivots, outlets, alerts | none | read-only | full ops status including `frostArmCapacity` and `waterOpsAlerts` ids | none | `src/farmbench/tools/registry/water-operations.ts` (`case 'status'`) | source-verified |
| Winterise | `winterise_irrigation` and `manage_water_ops action:winterise`; generated fallback schema | `fieldWorkToolEntries` order 15.15, phase `M/A/E`; also `waterOpsToolEntries` (105.1) | `createWinteriseIrrigationWorkOrder` (or `action:winterise` wrapper) | refuses dryland (`NO_IRRIGATION_SYSTEM`), `ALREADY_CONTAINED` if already winterised or a pending order exists, checks cash 6,000 c, posts the ledger, then either activates the order (when machine+operator supplied) or completes and stamps immediately | if activated, completion → `applyWinteriseCompletion` | writes `field.winterisedYearIndex`/`winterisedDay`; `winterisationStatus` sees it for the current crop year | returns `winterised`, `completed`, `winterisationCostCents`, `dueDay`, overdue warning | debit `utilities`, credit `cash`, 6,000 c once per crop year | `src/farmbench/tools/registry-work-orders.ts#createWinteriseIrrigationWorkOrder`; `src/farmbench/engine/water-rights.ts#applyWinteriseCompletion`, `#winterisationStatus`, `#WINTERISATION_DEADLINE_DAY`, `#WINTERISATION_COST_CENTS` | source-verified |
| Night burst + repair | automatic (no tool) + `repair_burst_pipe` and `get_winterisation_status` | `infrastructureToolEntries` orders 59.97/59.98 | `repair_burst_pipe` clears the stamp; `burstPipeOutcome` prices 65,000 c | Night (`agronomy-field-weather.ts`): if field has an irrigation system, `winterisationStatus` is not winterised and overdue (day > 280), and the night is cold (`frost` event or `tMinC < 0`), `burstPipeOutcome` produces a 21-day `burstUntilDay` and 65,000 c; `agronomy.ts` stamps `burstUntilDay` + `burstCostPosted`, `agronomy-charges.ts` posts `repairs`/cash once | `createAgronomySystem`; `settleAgronomyCharges` | `field.burstUntilDay` (absolute day), `burstCostPosted`, `IRR-` gate `PIPE_BURST_ACTIVE`; `assertWater` untouched; repair clears the stamp without double charging | `BURST_PIPE` notice (once per field-year) naming `repair_burst_pipe`; `get_winterisation_status` per-field `burstActive`, `burstUntilDay` | debit `repairs`, credit `cash`, 65,000 c posted once by Night | `src/farmbench/engine/agronomy-field-weather.ts` (burst block); `src/farmbench/engine/agronomy.ts` (stamp); `src/farmbench/engine/agronomy-charges.ts#settleAgronomyCharges`; `src/farmbench/engine/water-rights.ts#burstPipeOutcome`, `#clearBurstFromField`, `#pipeBurstIrrigationGate`; `src/farmbench/tools/registry/infrastructure.ts` | source-verified |
| Planting frost gate | `plant_field` with `frostOverride`/`frost_override`, `forecastMinC` | `fieldWorkToolEntries` (`plant_field`) phase `*` | `plantingFrostAssessment` → `frostPlantingGate` | seeded weather is authoritative (caller `forecastMinC` is ignored when the seed is present and echoed in `ignoredArgs`); a tender crop facing forecast frost requires `frostOverride: true` or returns `FROST_RISK` | none | on override, the plant effect carries `seedFrostGated` and `frostStandFailed` risk; persisted stand can fail | `FROST_RISK` code with `requiresOverride`, `failedStandRisk`, warnings | none at gate | `src/farmbench/tools/registry-work-order-planting.ts#plantingFrostAssessment`; `src/farmbench/engine/water-rights.ts#frostPlantingGate`, `#FROST_TENDER_CROPS` | source-verified |

## Trace

1. **Exposed.** `manage_water_ops` exposes a 9-value action enum (`frost`, `trough`, `heater`,
   `pivot`, `outlet`, `block`, `unblock`, `status`, `winterise`) in its hand-written schema.
   `winterise_irrigation` (15.15) and `get_winterisation_status` (59.97) / `repair_burst_pipe`
   (59.98) each have one entry. `plant_field` carries the frost override fields in its generated
   schema.
2. **Reachable.** No availability gate. The `frost` action requires a hardiness-table crop and a
   forecast at or below `hardiness + 3 °C`; `pivot`, `outlet`, `winterise` require a real
   irrigation system or installed tile, with a named `enablingTool` when missing.
3. **Executed.** `armFrostProtection` charges 18,000 c and writes an `FrostArmRecord` with
   `targetDay` (default = current day, so same-day Evening/Morning arming resolves at that
   Night). `advanceWaterOpsNight` runs in the Night domain pass (`labor-system.ts`), matches
   `frostArmOrdinal(arm) === now`, resolves `frostProtectionOutcome` against the *actual*
   `dailyWeather(seed, targetDay).tMinC`, and stamps `frostGuardOrdinal = now` +
   `frostGuardSurvivalFactor`. It never overwrites a stronger previous-night guard
   (`activeGuards` map). A non-tender crop arm produces no guard.
4. **Effective.** On the following day's agronomy tick, `frostGuardActiveOn(guardOrdinal,
   year, day)` (`cropDayOrdinal - 1`) feeds `guardedLastNight` into the crop-kill gate, so the
   arming has a real survival effect on the freeze night. The verdict uses the single hardiness
   table (`FROST_CROP_HARDINESS_C`) and the frost-pocket offset.
5. **Observable and recoverable.** `manage_water_ops status` publishes pending arms and remaining
   night capacity, active frost guards, pivots and outlets plus `waterOpsAlerts` ids; the
   observation fan-in appends `waterOpsAlerts(state)`. `get_winterisation_status` names
   `winterise_irrigation` or `repair_burst_pipe`. A burst blocks irrigation with
   `PIPE_BURST_ACTIVE` + `enablingTool: repair_burst_pipe` and clears after the priced repair.
6. **Settled and durable.** Frost arm 18,000 c, pivot service 6,000 c, winterisation 6,000 c and
   burst repair 65,000 c each post once to the ledger. `burstCostPosted` prevents the repair
   tool from charging a second time after Night already posted the bill; `winterisationStatus`
   only honours a stamp from the current crop year; the day-280 deadline is 280 in every year.
7. **Repeatable.** A second crop year requires a new `winterise_irrigation` (the previous
   `winterisedYearIndex` no longer matches); `frostArms` are pruned once their target ordinal
   passes; `frostGuardActiveOn` only honours the immediately previous night.

**Defects visible at this stage**

- **IRR-04 (Medium)**: there is no pre-freeze alert naming `manage_water_ops action:frost`. The
  only frost-related alert (`waterOpsAlerts`) requires an already-armed unresolved arm whose
  target day has arrived. The agent must poll the forecast and hardiness table itself. In
  addition, `manage_water_ops` accepts a caller `forecastMinC` and passes it to
  `frostProtectionEligibility` before the weather fallback, so an agent can arm in warm weather
  by supplying a fake low forecast (the Night resolution then uses real weather and awards a
  0.7/0.85 guard regardless — a self-inflicted 18,000 c cost, not an exploit).
- **IRR-06 (Medium)**: `inspect_pivot` writes a caller-supplied `uniformityPct`; no engine process
  lowers uniformity, so the pivot-service recovery loop is only reachable if the caller invents
  the clogging.

**Stage verdict:** frost arming, Night resolution, pivot service, drainage outlet and the
winterisation/burst/repair loop are exposed, reachable and settled. The only visibility gap is the
missing pre-freeze alert and the caller-tightenable forecast gate. Evidence class:
`source-verified`; no runtime probe.
