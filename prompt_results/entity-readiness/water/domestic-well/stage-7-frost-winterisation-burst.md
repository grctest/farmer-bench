# Stage 7 - Frost, winterisation and burst pipe (domestic well)

**Verdict: Mostly functional / partially functional on richness** [source-verified]. The day-280 deadline, status predicate, winterise completion stamp, frost planting gate, priced frost guard, deterministic burst outcome, 21-day repair window, physical irrigation gate and single-authority repair bill are all live, persisted and recoverable. The containment variant of burst cleanup has no live caller (DW-11), frost eligibility reads a different weather source than the kill gate (DW-19), and the activation path needs the pivot machine.

Persona record: seed `3`, ruleset `standard`, opening `home_place_40`, 365-day horizon. Runtime **not re-probed**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | pass | `manage_water_ops` (`water`, 105.1, `M/A/E`) frost/pivot/winterise actions; `winterise_irrigation` (15.15); `repair_burst_pipe` (59.98); `get_winterisation_status` (59.97, `*`); `get_water_status` burst fields. |
| Reachable | pass | Winterise requires `hasIrrigationSystem` (a right or a pivot marker). Buying the domestic right (or any irrigation order that persists the implicit right) satisfies it. Repair needs a persisted burst stamp. |
| Executed | pass | `applyWinteriseCompletion` is called both from the work-order completion dispatch and directly by `createWinteriseIrrigationWorkOrder`; `repair_burst_pipe` clears the stamp through `clearBurstFromField`. |
| Effective | pass | The burst stamp blocks irrigation through `applyBurstFromField` in feasibility and settlement; the frost guard changes the kill-gate survival/buffer; winterisation stands the Night burst check down. |
| Observable | pass | `get_winterisation_status` publishes `deadlineDay`, `burstRepairCostCents`, `winterised`, `overdue`, `dueDay`, `daysUntil`, `burstActive`, `burstUntilDay`, `enablingTool`; `get_water_status.fields[]` publishes the same burst fields; the observation alert `winterisation:<field>` fires when overdue; notices `BURST_PIPE`, `PIPE_BURST_ACTIVE`, `FROST_PROTECTION_RESULT`. |
| Settled | pass | Winterisation posts 6,000 cents at booking (utilities/cash, once per crop year because an already-winterised field returns `ALREADY_CONTAINED` before posting). Night burst posts 65,000 cents once per field-year through `postOnceKeyedLedgerEntry`; `repair_burst_pipe` sees `burstCostPosted` and clears without a second charge. Frost arm posts 18,000 at arm time. |
| Repeatable | pass | One burst per field-year (notice id), repair clears the stamp and cost marker, winterisation is year-scoped so the next year must be re-done. |

## Trace

| Seam | Detail |
|---|---|
| Tool/schema | `manage_water_ops` actions `frost`, `pivot`, `winterise` (`waterOpsInputSchema` hand-written); `winterise_irrigation` (generated mutation; `field_id` admitted, `machine_id`/`operator_id` not); `repair_burst_pipe` (generated mutation; `field_id` admitted); `get_winterisation_status` (generated read, no args needed). |
| Registration/availability predicate | Admitted; `M/A/E` except the status reads (`*`); no state predicates. |
| Handler | `src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries`; `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (winterise); `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries` (repair, winterisation status). |
| Engine mutation | `src/farmbench/engine/water-operations.ts#armFrostProtection`, `#advanceWaterOpsNight`, `#servicePivot`; `src/farmbench/engine/water-rights.ts#applyWinteriseCompletion`, `#applyBurstToField`, `#clearBurstFromField`, `#applyBurstFromField`; `src/farmbench/engine/agronomy-charges.ts#settleAgronomyCharges` (burst ledger). |
| Scheduler/Night caller | `advanceWaterOpsNight` in `labor-system.ts#runNightDomainPasses` (Night only, after agronomy). Night burst detection in `agronomy-field-weather.ts#settleFieldWeatherAndSoil`; posting in `agronomy.ts` -> `settleAgronomyCharges`. |
| Persisted state/invariants | `field.winterisedYearIndex`, `field.winterisedDay`, `field.burstUntilDay` (absolute ordinal), `field.burstCostPosted`, `field.frostGuardOrdinal`, `field.frostGuardSurvivalFactor`, `extendedSystems.waterOps.frostArms[]` (bounded 24, 4 per night). Invariants validate dates; the burst fields are optional module augmentations. |
| Observation | `get_winterisation_status`, `get_water_status`, `waterService`, winterisation alert, `waterOpsAlerts` (due frost arms, frozen troughs), notices above. |
| Ledger/NAV | 6,000 winterise; 65,000 burst repair (Night or repair tool, never both); 18,000 frost arm; 6,000 pivot service. All balanced account/cash pairs. |
| Exact source symbols | `src/farmbench/engine/water-rights.ts#WINTERISATION_DEADLINE_DAY` (280), `#WINTERISATION_COST_CENTS` (6,000), `#BURST_PIPE_REPAIR_COST_CENTS` (65,000), `#BURST_REPAIR_WINDOW_DAYS` (21), `#winterisationStatus`, `#applyWinteriseCompletion`, `#hasIrrigationSystem`, `#burstPipeOutcome`, `#totalBurstRepairCostCents`, `#applyBurstToField`, `#burstActive`, `#clearBurstFromField`, `#PIPE_BURST_IRRIGATION_CODE`, `#pipeBurstIrrigationGate`, `#applyBurstFromField`, `#frostPlantingGate`, `#frostProtectionEligibility`, `#frostProtectionOutcome`, `#FROST_PROTECTION_COST_CENTS` (18,000), `#FROST_PROTECTION_FORECAST_BUFFER_C` (3), `#frostGuardActiveOn`, `#cropDayOrdinal`; `src/farmbench/engine/water-operations.ts#armFrostProtection`, `#advanceWaterOpsNight`, `#MAX_FROST_ARMS_PER_NIGHT`, `#MAX_FROST_ARM_RECORDS`, `#FROST_GUARD_BUFFER_C`, `#burstSpillOutcome`, `#clearBurstWithSpillContainment`, `#applyBurstSpillContainmentIfEnabled`, `#BURST_SPILL_CLEANUP_COST_CENTS`, `#BURST_SPILL_VOLUME_L`; `src/farmbench/engine/agronomy-charges.ts#settleAgronomyCharges`; `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates`. |
| Evidence class | source-verified. |

## The hazard math, exactly (source-verified)

- `winterisationStatus`: `winterised = winterisedYearIndex === yearIndex && (winterisedDay ?? 0) <= day`; `overdue = !winterised && day > 280`; `dueDay = 280`.
- `frostPlantingGate`: only for crops in `FROST_TENDER_CROPS` (the hardiness table's key set). Threshold is the crop hardiness (oats/barley -5 C, +2 C otherwise). If the effective forecast (forecast + protected buffer, default forecast 5 C) is above the threshold, no gate. Otherwise `failedStandRisk = effectiveForecast <= 0 ? 0.65 : 0.3`, and the call is gated with `requiresOverride: true` unless `override === true`.
- `frostProtectionOutcome`: non-protected -> survival 1, cost 0; protected -> `lift = forecast <= 0 ? 0.35 : 0.2`, `survival = min(1, 0.5 + lift)` = 0.85 or 0.7, cost 18,000.
- `burstPipeOutcome`: no burst if winterised, not overdue, or no cold snap. Otherwise 65,000 cents and `burstUntilDay = absoluteDay(year, day) + 21` when the date is supplied.
- Night burst condition in agronomy: `hasIrrigationSystem` and Night and `coldSnap = frost event active || field tMinC < 0` and unwinterised and overdue, once per field-year.
- Frost guard consumption in the kill gate: `guardedLastNight` uses the *canonical ordinal* comparison; agronomy re-implements it inline (DW-19). The guard adds `FROST_GUARD_BUFFER_C = 3 C` to the protected buffer and supplies the survival factor.

## Findings

- **DW-11 (Medium)** - burst-spill containment has no live caller. See [findings-and-fixes.md](findings-and-fixes.md#dw-11).
- **DW-18 (Low)** - dual winterisation entries and entry drift. See [findings-and-fixes.md](findings-and-fixes.md#dw-18).
- **DW-19 (Low)** - frost forecast source split and inline guard predicate. See [findings-and-fixes.md](findings-and-fixes.md#dw-19).
- **DW-04 (High)** - queued winterise activation without a pivot machine when machine/operator are supplied. See [findings-and-fixes.md](findings-and-fixes.md#dw-04).
