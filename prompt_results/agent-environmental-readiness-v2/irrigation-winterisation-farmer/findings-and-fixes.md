# Findings and fixes - irrigation winterisation (re-audit)

Verdict **READY-WITH-GAPS**. The winterisation chain is live end to end: a real day-280 deadline,
two winterise verbs that stamp the field, a deterministic Night burst, a once-keyed 65,000c repair,
and a 21-day irrigation lock with a repair tool that clears it. The remaining gaps are a fee posted
before the order can fail to bind (High), a pivot-service verb that still does not winterise, a
nominal winterisation lens that measures soil fertility instead, a calendar-gated burst, an
unreachable spill-containment path, and a farm-wide winterisation alert that fires on dryland
fields.

This re-audit is **static** - lat.md docs, README, prior report and `src/` were read; no tests,
check chains or 365-day simulations were run. **No runtime probe was run.**

## Resolved since previous audit

- **`burstUntilDay` typing (prompt claim, not a numbered finding) - resolved.** `FieldState` now
  declares `burstUntilDay?: number` at `src/farmbench/engine/state/field-state.ts:267`, and
  `winterisedYearIndex`/`winterisedDay` at `208-209`; `get_water_status` reads them without a cast
  (`src/farmbench/tools/registry/water.ts:294-296`). Some call sites still cast redundantly
  (`infrastructure.ts:633-638`, `667-673`; `water-operations.ts:973`), which is harmless.
- **"Stale profitability prose" (prompt claim) - no counterpart found.** No prior numbered finding
  of this lens matches it. The only stale prose corrected in this pass is the previous stage-6
  claim that an expired, unrepaired burst was never charged - Night posts the repair at burst time
  (`agronomy.ts:2177-2237`), so it was charged; see [06-recovery.md](06-recovery.md).
- **No prior numbered finding is fully resolved.** F1, F2 and F4 are partially resolved; F3 and F5
  are unchanged. Evidence for each is in the open list below.

## Open findings

### W1 [High] Winterise fee posts before the order can bind, and a retry charges again

- **Where:** `src/farmbench/tools/registry-work-orders.ts#createWinteriseIrrigationWorkOrder`
  (`2448-2599`): fee at `2526-2542`, activation at `2561-2573` (only when both
  `machine_id` and `operator_id` are supplied); `#activateCropWorkOrderCore` (`2656-2784`) can
  return `IMPLEMENT_INCOMPATIBLE`/`NO_CAPABLE_EQUIPMENT` (`2734-2767`) or `QUEUED` (`2729-2783`).
- **Why:** 6,000c is debited and, on a failed or still-unrun activation, the field is not stamped
  winterised. A second call passes `winterisationStatus(...).winterised === false` and charges
  another 6,000c. The starting fleet has no pivot and only `irrigation_pivot` carries the
  `winterise_irrigation` capability (`src/farmbench/catalog/data/equipment.json:545`), so passing
  an advertised `machine_id`/`operator_id` (visible in the `manage_water_ops` schema) plausibly
  pays and fails. With only one of the two supplied, the code skips activation and completes the
  order directly, silently ignoring the id.
- **Fix:** post the fee after successful activation/completion, or key it once per field-year
  (mirror `burstIrrigationRepairOnceKey`) with a persisted marker and refund/reuse on failure.
  Return `chargePosted` and the fee, and never leave a paid-but-unstamped field.
- **Evidence:** source-verified.

### F1 [Medium] `servicePivot` still does not winterise

- **Status: Partially resolved.** `src/farmbench/engine/water-operations.ts#servicePivot`
  (`662-724`) still only raises pivot uniformity. The remediation added a `winterise` action to
  `manage_water_ops` (`src/farmbench/tools/registry/water-operations.ts:34-44`, `257-280`) and an
  overdue-only warning `winterisation_overdue:pivot_service_does_not_winterise`
  (`registry/water-operations.ts:215-255`). The warning appears only after day 280, and pivot
  service costs the same 6,000c as winterisation.
- **Fix:** have `servicePivot` stamp winterisation in the frost-risk window (or refuse and redirect),
  and echo `winterisation` on every pivot result.
- **Evidence:** source-verified.

### F2 [Medium] The winterisation lens does not measure winterisation

- **Status: Partially resolved.** A lens id now exists -
  `soilLens('irrigation-winterisation-farmer', 'soil.waterMm + N', FERTILE, DEPLETED,
  ['winterised', 'burst'])` at `src/farmbench/runner/lifecycle-drivers-environmental.ts:1067-1073` -
  but `soilLens` (`427-441`) only patches `field.soil` from `FERTILE`/`DEPLETED` (`746-761`). It
  never touches `winterisedYearIndex`, `winterisedDay`, `burstUntilDay`, the 65,000c repair or the
  irrigation lock, has no forced freeze and no day advance. `PAIRED_ENVIRONMENTAL_LENSES`
  (`1827-1860`, 365-day paired lenses) has no winterisation entry. The committed
  `docs/reference/scripted-year-baseline.json` lens result (seed 3, +142,479c NAV, pass) is
  therefore a soil-fertility delta, not the winterisation payoff.
- **Fix:** implement a dedicated transform (winterised stamp vs absent, forced post-day-280 freeze,
  365-day horizon) that prices the repair and lost irrigation days, then regenerate the baseline.
- **Evidence:** source-verified (registry/transform) + committed-artifact (baseline).

### F3 [Medium] Burst requires day > 280, so an early hard freeze cannot burst

- **Status: Still present.** `src/farmbench/engine/water-rights.ts#burstPipeOutcome` (`1093-1112`)
  requires `overdue`, and `winterisationStatus` (`1062-1076`) sets `overdue` only when
  `day > WINTERISATION_DEADLINE_DAY` (280). `agronomy-field-weather.ts:270-276` supplies the cold
  trigger, but the calendar term wins first.
- **Fix:** allow `!winterised && coldSnap && (overdue || tMinC < -5)`, and publish the hard-freeze
  threshold in the status tool.
- **Evidence:** source-verified.

### W2 [Medium] Burst spill containment is unreachable; the read view can never show a containment

- **Where:** `src/farmbench/engine/water-operations.ts#clearBurstWithSpillContainment` (`964-1078`),
  `#applyBurstSpillContainmentIfEnabled` (`1080-1089`), `#burstSpillContainmentView` (`926-957`),
  `#waterSystemStatus` (`269-316`); `repair_burst_pipe` in
  `src/farmbench/tools/registry/infrastructure.ts:653-752` clears the stamp directly.
- **Why:** no tool or Night path calls the containment writer, so the 8,000c cleanup, the waste
  spill record, the reportable-spill notice and the soil-water credit never happen and the view is
  always empty. `lat.md/land-water.md:130` describes the caller as reachable. Prior irrigation
  equipment audits recorded the same gap as FB-11-04.
- **Fix:** expose a `manage_water_ops` action (e.g. `contain_spill`) that calls the helper, or run
  containment from `repair_burst_pipe` when enabled, and publish the view in the result.
- **Evidence:** source-verified.

### W3 [Medium] Winterisation alert and observation `dueCount` fire on fields with no irrigation system

- **Where:** `src/farmbench/engine/observe-alerts.ts:1275-1293` (`environmentalReadinessAlerts`,
  per-field loop from `1174`); `src/farmbench/engine/observe-views.ts:2938-2950` (`dueCount`).
- **Why:** neither is gated by `hasIrrigationSystem`, so from day 281 every field - including the
  opening `F-001` before any water right exists, and any dryland parcel bought later - raises a
  high-severity "not winterised ... call winterise_irrigation" alert and is counted due. The status
  tool shows no such field (`infrastructure.ts:607-615`) and the winterise tool refuses it with
  `NO_IRRIGATION_SYSTEM` (`registry-work-orders.ts:2459-2472`). The enabling hint is a dead end.
- **Fix:** apply the same `hasIrrigationSystem({water, fieldId, pivotUniformityPct})` predicate in
  both places, and include the field ids in the observation block.
- **Evidence:** source-verified.

### F4 [Low] Status and notices omit cost / lock fields

- **Status: Partially resolved.** `get_winterisation_status`
  (`src/farmbench/tools/registry/infrastructure.ts:599-647`) now publishes `burstActive`,
  `burstUntilDay` and `burstRepairCostCents`, and `get_water_status` adds `burst`, `burstUntilDay`
  and `repairDeadline` (`water.ts:294-296`). Still missing: `closeOutCostCents` (6,000),
  a named `irrigationLocked` (derivable from `burstActive`), and the `BURST_PIPE` notice carries no
  cost or deadline (`agronomy-field-weather.ts:290-297`). `FieldWaterBudgetView`
  (`water-rights.ts:2113-2257`) has winterisation but no burst fields, so `get_field_status` cannot
  answer "is my pipe burst?".
- **Fix:** add `closeOutCostCents`, `irrigationLocked` and `burstCostPosted` to the status tool,
  put `repairCostCents`/`burstUntilDay` in the notice, and add burst fields to the budget view.
- **Evidence:** source-verified.

### F5 [Low] Flat repair cost with no persisted origin marker

- **Status: Still present.** `BURST_PIPE_REPAIR_COST_CENTS = 65_000`
  (`src/farmbench/engine/water-rights.ts:1041`) is flat regardless of acres or system value. The
  repair tool now reports `settledFrom`/`chargePosted` in its immediate result
  (`infrastructure.ts:741-749`), but nothing persists whether the bill was recorded or synthesised
  (`src/farmbench/engine/agronomy-charges.ts:46-59`), and the ledger memo has no origin.
- **Fix:** scale by acres within a published band and stamp the origin on the field, notice and
  ledger memo.
- **Evidence:** source-verified.

### W4 [Low] No pre-deadline winterisation warning

- **Where:** `src/farmbench/engine/observe-alerts.ts:1285` (alert only when `overdue`).
- **Why:** the agent learns about the deadline only after it passes, even though the observation
  already computes `forecastMinC`/`freezeRiskTonight` (`observe-views.ts:2044-2075`).
- **Fix:** emit a medium `WINTERISATION_DUE` alert from day 270 or when the field-local forecast is
  below 0, with `daysRemaining` and the enabling tool.
- **Evidence:** source-verified.

### W5 [Low] `get_winterisation_status` advertises `fieldId` but ignores it

- **Where:** provider schema from `src/farmbench/tools/input-schema-fallbacks.ts`
  (`TOOL_ARG_KEYS_BY_NAME.get_winterisation_status = ['action','fieldId','field_id']`) versus
  `src/farmbench/tools/registry/infrastructure.ts:599` (`invoke: (state) => ...`).
- **Fix:** accept and filter on `fieldId` (echoing it), or remove it from the recorded surface.
- **Evidence:** source-verified.

### W6 [Low] `totalBurstRepairCostCents` is dead in production while lat.md says settlement uses it

- **Where:** `src/farmbench/engine/water-rights.ts:1114-1122`; `lat.md/crop-operations.md:136`
  says "the sum is taken by totalBurstRepairCostCents"; `src/farmbench/engine/agronomy-charges.ts:60`
  sums inline. Only `tests/unit/engine/w8-integration-hooks.test.ts:15` calls it.
- **Fix:** use the helper in `settleAgronomyCharges`, or delete it and correct the doc.
- **Evidence:** source-verified.

### W7 [Low] Machine winterisation is a second, disconnected winterisation authority

- **Where:** `src/farmbench/engine/calibration.ts#winterisationDue` (`247-257`) and
  `#machineWinterisationDue` (`436-483`, freeze calendar days 45-330); emitted by
  `src/farmbench/engine/machinery-system.ts:2878-2927` only when
  `machineWinterisationGateEnabled` is passed, and `lat.md/machinery-labor.md:130-132` states the
  live factory passes neither flag.
- **Why:** the agent-facing story has two different winterisation calendars (machines vs
  irrigation) and the machine one is advisory-only and normally invisible.
- **Fix:** either wire the flag and state the machine consequence, or keep it out of the agent
  surface and name it as internal calibration; document the two calendars in one place.
- **Evidence:** source-verified.

### W8 [Low] The 21-day irrigation lock lands in the off-season

- **Where:** `src/farmbench/engine/water-rights.ts:1043-1044` (`BURST_REPAIR_WINDOW_DAYS = 21`)
  combined with the day-280 deadline; `src/farmbench/engine/weather.ts:240-257` monthly normals.
- **Why:** a burst needs `overdue` (after early October) and `tMinC < 0` (more likely November or
  December), so the lock mostly covers post-harvest weeks. The yield consequence the old stage-7
  text claimed is unmeasured and likely small; the real penalty is the flat 65,000c bill.
- **Fix:** tie the deadline to the freeze forecast (F3) or add a late-season irrigation use case,
  and measure the lock in the lens instead of asserting it.
- **Evidence:** source-verified (constants/weather normals); the economic size is unmeasured.

### W9 [Low] `winterise` without `fieldId` silently picks a field

- **Where:** `src/farmbench/tools/registry/water-operations.ts:58-82` (`winteriseTargetFieldId`)
  and `257-280`.
- **Why:** with several irrigated fields, one call can charge 6,000c on a field the agent never
  named, and only one field is winterised per call.
- **Fix:** require `fieldId` when more than one irrigated field exists, or echo the chosen field
  and the reason, and offer an `all` mode that reports each result.
- **Evidence:** source-verified.
