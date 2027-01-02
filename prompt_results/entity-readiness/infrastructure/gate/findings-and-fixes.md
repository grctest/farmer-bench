# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/plan-prompt/infra-06-gate.md`.

Method: static source verification. Evidence class `source-verified` only —
runtime behaviour was not re-probed. Every finding below names an exact
file/symbol, the fix, a positive regression scenario and a negative regression
scenario.

## Severity index

| ID | Severity | Summary |
|---|---|---|
| GATE-01 | High | Annual overdue clock never resets after an on-time inspection |
| GATE-02 | High | Gate economics negative; absence is free |
| GATE-03 | Medium | No passive condition decay; fresh inspection risk is 0 |
| GATE-04 | Medium | `daysUntilDue` not year-aware in status / `gates` desk |
| GATE-05 | Medium | Completed `construct_infrastructure` order does not restore condition |
| GATE-06 | Medium | Construct route unreachable from the opening fleet |
| GATE-07 | Medium | `field.infrastructureServiceFactor` has no live reader |
| GATE-08 | Medium | Failed gate blocks pasture assignment only, not crop field work |
| GATE-09 | Medium | Re-inspecting an already-failed gate can return `OK { failed: false }` |
| GATE-10 | Medium | `PASTURE_ASSET_FAILED` refusal does not name the failed asset |
| GATE-11 | Low | `dispose_infrastructure_asset` leaves stale field derates |
| GATE-12 | Low | Notice-code registry drift for infrastructure codes |
| GATE-13 | Low | Observation `assets` rows omit overdue / enabling fields |
| GATE-14 | Low | Inspection RNG coordinate omits `yearIndex` |
| GATE-15 | Low | Docs overstate realized gate theft uplift (0.2 vs 0.06) |
| GATE-16 | Low | Flood exposure can reach 25%, not the stated 15% cap, with runoff bonus |

---

## GATE-01 — Annual overdue clock never resets after an on-time inspection (High)

- **Problem:** `infrastructureOverdueDays` computes
  `(clock.yearIndex − lastInspectedYearIndex) × 365 + clock.day − dueDay`.
  A gate registered (or inspected) in year 0 on day ≤140 is therefore overdue
  again from day 141 of the *same* year, and at year 1 day 1 reads
  `226` overdue days (Night risk `≈0.45`). A healthy, on-time gate can fail
  before its next due day, and `get_infrastructure_status` keeps recommending
  `inspect_infrastructure_asset`.
- **Source:** `src/farmbench/engine/infrastructure-service.ts#infrastructureOverdueDays`
  (lines 87–100); also `#infrastructureDaysUntilDue` (106–117). Consumers:
  `advanceInfrastructureNight` (3398), `inspectInfrastructureAsset` (1088),
  `registry/infrastructure.ts:458`, `observe-views.ts:3699/3720`.
- **Fix:** Make the due origin the *next* due day after the last inspection:
  `const dueYear = lastInspectedYearIndex !== undefined && lastInspectedYearIndex === registeredYearIndex ? ... `
  — concretely, keep an `originYear = lastInspectedYearIndex ?? registeredYearIndex`
  and a `next due absolute day = originYear*365 + dueDay`, then advance the due
  point by `365` while it is in the past before subtracting, so an inspection
  at year 0 day 100 yields `nextDue = 1*365 + 140` and `overdue = 0` until then.
  Mirror the same origin logic in `infrastructureDaysUntilDue`.
- **Positive regression:** gate registered year 0 day 1 → inspected year 0 day
  100 → year 1 day 1 reports `overdueDays === 0`, `daysUntilDue === 139`, and
  `advanceInfrastructureNight` rolls no failure risk.
- **Negative regression:** year 1 day 141 reports `overdueDays === 1` and the
  Night failure risk includes `1 × 0.002`; a never-inspected gate registered
  year 0 still reads `overdueDays === 1` at year 0 day 141 (behaviour kept).

## GATE-02 — Gate economics negative; absence is free (High)

- **Problem:** Registration is `100,000c`, repair is `15,000c`
  (`round(100,000 × 0.15)`). The only live consequences of gate state are
  (a) theft exposure via `theftUpliftForKind` and (b) a pasture-assignment
  block. No code penalises a farm without a gate: `theftUpliftForKind` returns
  `0` when no gate asset exists (`infrastructureKindFactor` → 1), and
  `validatePastureAssignment` only checks failed assets. A failed gate raises
  the realized theft loss by only 6%: `0.2 × (1 − 0.7)` because the kind floor
  is `0.7`; with the theft catalog event at `annual_probability 0.05` and
  `severity: low` (2,500c base), the expected avoided loss is `≈7.5c/yr`.
  The expected return on a 100,000c gate is therefore negative; the
  profit-maximising agent never registers one.
- **Source:** `src/farmbench/engine/infrastructure-service.ts#infrastructureRegistrationCostCents`
  (69–80), `#INFRASTRUCTURE_SERVICE_DERATES` (`gate: 0.7`, 165–182),
  `src/farmbench/engine/farm-security.ts#theftUpliftForKind` (86–93),
  `src/farmbench/engine/finance/transfers-night.ts#theftNight` (198–290),
  `src/farmbench/catalog/data/events/events.json` (`theft` row).
- **Fix:** Either give a healthy gate an economic role that absence does not
  have — e.g. make `validatePastureAssignment` / field-access gates require a
  serviceable field gate (`failedInfrastructureKinds` split into
  `missing` vs `failed`), or scale `THEFT_UPLIFT_BY_ASSET.gate` and the
  `theftExposureFactor` floor so a failed gate is materially costly and a
  registered gate saves more than its annualised capital cost — and document
  the intended reference value. Do **not** simply document the negative
  economics as acceptable.
- **Positive regression:** a farm with no gate incurs a stated penalty (e.g.
  pasture assignment refused with a specific `GATE_REQUIRED` code, or a higher
  baseline theft factor), and one failed gate raises a high-severity theft
  loss materially above the healthy case.
- **Negative regression:** a healthy gate has an uplift of exactly 0 and no
  theft penalty; an unknown kind has no uplift; the `theftExposureFactor`
  remains capped at 2.

## GATE-03 — No passive condition decay; fresh inspection risk is 0 (Medium)

- **Problem:** `structuresWearNight` only wears `state.structures` and
  manure-storage facilities; infrastructure assets are untouched. A gate
  registered at `conditionPct: 100` has inspection risk
  `min(0.95, 0 + overdue × 0.002)` = `0` whenever on time, so the 140-day
  inspection cannot fail in a clean year and condition never decays without
  weather or a failed inspection.
- **Source:** `src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight`
  (only `state.structures` and manure storage); `inspectInfrastructureAsset`
  risk at `infrastructure-assets.ts:1089`; no writer lowering
  `InfrastructureAssetState.conditionPct` except failure (`-15`), weather/flood.
- **Fix:** Include infrastructure assets in the monthly wear pass (e.g. the
  same 0.5-point step) or add a documented per-kind wear rate in
  `infrastructure-service.ts`, and call it from `structuresWearNight` /
  `advanceInfrastructureNight`.
- **Positive regression:** a gate left uninspected for 365 days has
  `conditionPct < 100` and a non-zero inspection risk before the due day.
- **Negative regression:** a freshly registered gate at `conditionPct: 100`
  is not worn on day 1 and still has risk 0 on its due day.

## GATE-04 — `daysUntilDue` is not year-aware (Medium)

- **Problem:** `get_infrastructure_status` and the `gates` desk projection
  compute `daysUntilDue: Math.max(0, asset.dueDay - state.clock.day)`, which
  clamps to 0 and ignores the year, contradicting the year-aware
  `overdueDays`. At year 1 day 10 with due day 140 the status shows
  `daysUntilDue === 130` and `overdueDays === 235` (after GATE-01 the two
  numbers can disagree in sign and magnitude).
- **Source:** `src/farmbench/tools/registry/infrastructure.ts:459`;
  `src/farmbench/engine/observe-views.ts:4130`; correct helper
  `infrastructure-service.ts#infrastructureDaysUntilDue` (106–117).
- **Fix:** Replace both `Math.max(0, asset.dueDay - state.clock.day)` sites
  with `infrastructureDaysUntilDue(state, asset)` (and either allow negative
  values or expose `Math.max(0, ...)` only as a separate `daysOverdue`).
- **Positive regression:** year 1 day 1 after a year-0 inspection reports the
  same `daysUntilDue` in status, `assetWatch` and `gates`.
- **Negative regression:** `daysUntilDue === -overdueDays` whenever overdue;
  no cross-year sign flip.

## GATE-05 — Completed `construct_infrastructure` order mutates nothing (Medium)

- **Problem:** `applyFieldOperationCompletion` returns `state` unchanged for
  `operation === 'construct'` unless the effect is `construct_structure`. The
  `construct_infrastructure` work order therefore completes without applying
  its `conditionGain`; `applyInfrastructureConstruction` is called only from
  `repair_infrastructure_asset` when a `work_order_id` is supplied. An agent
  that reasonably stops after the work order sees no restoration.
- **Source:** `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`
  (1645–1665); `src/farmbench/tools/registry-work-orders.ts:851–905`;
  `src/farmbench/tools/registry/infrastructure.ts:340–420`;
  `src/farmbench/engine/infrastructure-assets.ts#applyInfrastructureConstruction`
  (1241–1335).
- **Fix:** Add a `construct_infrastructure` branch beside the
  `construct_structure` branch in `applyFieldOperationCompletion` that calls
  `applyInfrastructureConstruction(state, { assetId: effectData.assetId,
  workOrderId: order.id, machineId: order.lastMachineId ?? order.machineId,
  clock: completedClock })`, retaining the existing idempotency checks; keep
  `repair_infrastructure_asset(work_order_id)` idempotent.
- **Positive regression:** completing one `construct` order bound to a
  condition-60 gate raises it to 70 and emits `INFRASTRUCTURE_CONSTRUCTED`
  once; re-running the completion helper is a no-op.
- **Negative regression:** a failed/cancelled work order or an `assetId` that
  does not match the bound effect grants no condition.

## GATE-06 — Construct route unreachable from the opening fleet (Medium)

- **Problem:** `machineCapabilityVerdict` requires a fleet `construct`
  capability. The opening fleet contains none, and the only construct-capable
  machines are the skid-loader variants (3,000,000c new, 1,575,000c used) and
  specialist structures (TMR mixer, parlour, bulk tank). Construct is therefore
  effectively unreachable for restoring a gate; and `applyInfrastructureConstruction`
  clears `failed` only when the resulting condition exceeds
  `STRUCTURE_FAILED_CONDITION_PCT` (20), so a failed gate at condition 0 needs
  three crop years of construct jobs (one gain per `constructYearIndex`).
- **Source:** `src/farmbench/catalog/data/equipment.json` (`skid_loader*`,
  starting_fleet has no `construct`); `machine-capability.ts:405–520`;
  `infrastructure-assets.ts:1270–1295` (construct-year and >20 restore).
- **Fix:** Either add a low-cost hand/labour construct path for small
  infrastructure assets, surface the requirement and cost at
  `construct` work-order creation (e.g. a `NO_CAPABLE_EQUIPMENT` hint naming
  `buy_machine` vs `repair_infrastructure_asset`), or make `repair_infrastructure_asset`
  the documented canonical path and drop the misleading construct condition
  gain for infrastructure assets.
- **Positive regression:** with a capable machine bound, `start_work_order
  operation=construct assetId=<gate>` becomes dispatchable and its completion
  restores condition (after GATE-05).
- **Negative regression:** with no construct-capable machine the order is
  refused with `NO_CAPABLE_EQUIPMENT` and a specific enabling tool, with no
  state change.

## GATE-07 — `field.infrastructureServiceFactor` has no live reader (Medium)

- **Problem:** `applyInfrastructureServiceDerates` writes
  `field.infrastructureServiceFactor` from `fieldInfrastructureServiceFactor`
  for every field, including the gate's contribution. A repository-wide search
  finds no reader other than the writer's own equality comparison. So the
  general derate is persisted but changes no settlement or production read;
  the only live consumers of gate condition are theft, pasture blocking, NAV
  and status reads.
- **Source:** `src/farmbench/engine/infrastructure-service.ts#fieldInfrastructureServiceFactor`
  (230–250), `#applyInfrastructureServiceDerates` (262–292);
  `src/farmbench/engine/infrastructure-service.ts:16` (field declaration).
- **Fix:** Read `field.infrastructureServiceFactor` in a live field settlement
  (e.g. work-window / trafficability / drainage-adjacent yield factor) or
  remove the field from `FieldState` to avoid a false capability signal.
- **Positive regression:** a failed field-scoped gate writes the derated
  `field.infrastructureServiceFactor` and a live read (e.g. trafficability or
  `effectiveDrainageCoefficientMmPerDay` if gated by access) reflects it.
- **Negative regression:** a healthy gate leaves the factor at 1 and changes
  no settlement.

## GATE-08 — Failed gate blocks pasture assignment only (Medium)

- **Problem:** `infrastructureBlocksField` checks
  `DRAINAGE_ASSET_KINDS = ['ditch','culvert','lane','field_entrance']`,
  which excludes `gate`. The scheduler therefore does not pause crop work on a
  field whose only failed asset is a gate, and
  `field-work-irrigation-gates.ts` only refuses wells/pumps. Only
  `validatePastureAssignment` (via `failedInfrastructureKinds`) blocks, and
  only pasture. Per `lat.md/land-water.md` this matches the written design, but
  it caps the access interaction the audit asks about.
- **Source:** `infrastructure-service.ts:184–190` (`DRAINAGE_ASSET_KINDS`),
  `infrastructure-assets.ts:1438–1455` (`infrastructureBlocksField`),
  `housing.ts:572–604` (`validatePastureAssignment`),
  `registry/field-work-irrigation-gates.ts:40–60`,
  `engine/scheduler/index.ts:981/1265/1835/1913`.
- **Fix:** Decide and encode the contract: either add `gate` (and `fence`)
  to a field-scoped access-block set in a re-opened
  `infrastructureBlocksField` / `infrastructureFieldGate` so a failed field
  gate pauses crop work with the existing `FIELD_BLOCKED_BY_GATE` path, or
  state in `lat.md` that only drainage/access kinds block crop work and remove
  the "field blocking" expectation for gate.
- **Positive regression:** a failed field-scoped gate pauses a crop work order,
  names the gate id/kind with `repair_infrastructure_asset`, and the order
  resumes after repair.
- **Negative regression:** a failed barn/pump/generator does not block field
  work; an unscoped gate blocks only pasture, not crop work, per the chosen
  contract.

## GATE-09 — Re-inspecting an already-failed gate can return `OK` (Medium)

- **Problem:** `inspectInfrastructureAsset` returns
  `failed: draw < risk`, not `asset.failed === true`. Re-inspecting an
  already-failed gate recomputes the draw (without charging a second −15
  because `newlyFailed` is false) and can return `code: 'OK'` with top-level
  `failed: false` while the persisted asset remains `failed: true`. An agent
  reading the code may think the gate is healthy.
- **Source:** `infrastructure-assets.ts#inspectInfrastructureAsset`
  (1075–1140); consumer `registry/infrastructure.ts:496–509`.
- **Fix:** Return `failed: asset.failed === true` (and/or only emit
  `INSPECTION_DEFECT` when the asset is failed), keeping `newlyFailed` for the
  −15 penalty; document that an already-failed asset stays failed.
- **Positive regression:** re-inspecting a failed gate always returns
  `failed: true` and `code: 'INSPECTION_DEFECT'` with no second −15.
- **Negative regression:** a healthy gate that passes its draw returns
  `failed: false` and `code: 'OK'`; the −15 still applies only on the first
  failure.

## GATE-10 — Pasture refusal does not name the failed asset (Medium)

- **Problem:** `validatePastureAssignment` returns
  `{ ok: false, code: 'PASTURE_ASSET_FAILED', enablingTool: 'repair_infrastructure_asset' }`
  without the failed asset ids or kinds. The agent must call
  `get_infrastructure_status` to discover which gate blocked the assignment.
- **Source:** `src/farmbench/engine/housing.ts#validatePastureAssignment`
  (572–604) and its callers `registry/housing.ts#invokeAssignPasture`
  (1029–1068), `registry/field-work.ts:1690–1735`.
- **Fix:** Include `failedAssetIds` and `failedKinds` from
  `failedInfrastructureKinds` / the asset list in the refusal data (the
  structured `infrastructureFieldGate` already produces these for drainage
  kinds).
- **Positive regression:** assigning pasture to a field with a failed gate
  returns the gate id and kind in the `PASTURE_ASSET_FAILED` payload.
- **Negative regression:** an unblocked field returns `OK` with no failed
  asset list.

## GATE-11 — `dispose_infrastructure_asset` leaves stale field derates (Low)

- **Problem:** the dispose handler filters the asset out of
  `extendedSystems.infrastructure.assets` without calling
  `applyInfrastructureServiceDerates`. Any field-scoped
  `field.infrastructureServiceFactor` / `field.drainage.assetServiceFactor`
  (and gate's contribution to the former) remains stale until another
  inventory mutation runs.
- **Source:** `src/farmbench/tools/registry/infrastructure.ts#dispose_infrastructure_asset`
  (1249–1305); `infrastructure-service.ts#applyInfrastructureServiceDerates`
  (262–292).
- **Fix:** Run `applyInfrastructureServiceDerates` on the post-filter state
  before returning.
- **Positive regression:** disposing a failed field-scoped gate clears the
  field's derated factor back to the remaining inventory's value.
- **Negative regression:** disposing an unlinked gate on another field leaves
  that field's factor untouched.

## GATE-12 — Notice-code registry drift (Low)

- **Problem:** `INFRASTRUCTURE_CONSTRUCTED` and `INFRASTRUCTURE_INSPECTION_DUE`
  are emitted but are not present in `NOTICE_TOOL_BY_CODE` or the severity
  sets (`INFRASTRUCTURE_INSPECTION_DUE` defaults to `low`); the per-kind codes
  `INFRASTRUCTURE_FAILED_<KIND>` (e.g. `INFRASTRUCTURE_FAILED_GATE`) are also
  absent. The emitted notices carry an explicit `enablingTool`, so an agent
  sees the tool, but code-driven lookups (`noticeEnablingTool(code)`) return
  `undefined` and notice-severity consumers do not treat an inspection-due
  notice as actionable.
- **Source:** `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE`
  (line ~5609), `HIGH_SEVERITY_NOTICE_CODES` (5759);
  `infrastructure-assets.ts:3509–3530` / `1320`.
- **Fix:** Add `INFRASTRUCTURE_INSPECTION_DUE: 'inspect_infrastructure_asset'`
  and `INFRASTRUCTURE_CONSTRUCTED: 'get_infrastructure_status'`, add
  `INFRASTRUCTURE_INSPECTION_DUE` to `MEDIUM_SEVERITY_NOTICE_CODES`, and add a
  prefix-aware mapping for `INFRASTRUCTURE_FAILED_`.
- **Positive regression:** `noticeEnablingTool('INFRASTRUCTURE_INSPECTION_DUE')`
  returns `inspect_infrastructure_asset`; an inspection-due alert has `medium`
  severity.
- **Negative regression:** an unknown code returns `undefined` and keeps the
  default severity.

## GATE-13 — Observation `assets` rows omit fields (Low)

- **Problem:** `projectInfrastructureView` maps `infrastructure.assets` rows
  to `id`, `kind`, `conditionPct`, `dueDay`, `daysUntilDue`, `failed`,
  `floodProtected*` — omitting `overdueDays`, `lastInspected*`, `serviceFactor`,
  `repairCostCents` and `enablingTool`, all of which `get_infrastructure_status`
  and `assetWatch` publish.
- **Source:** `src/farmbench/engine/observe-views.ts` lines 4099–4116.
- **Fix:** Add the missing fields (mirroring the status projection) or point
  consumers at the `gates`/`assetWatch` slices from the same observation.
- **Positive regression:** `buildObservation(state).infrastructure.assets` row
  exposes `overdueDays` and `enablingTool` matching
  `get_infrastructure_status`.
- **Negative regression:** an asset without a field still emits its row with
  null field-scope fields and no crash.

## GATE-14 — Inspection RNG coordinate omits `yearIndex` (Low)

- **Problem:** `inspectInfrastructureAsset` draws on
  `uniform(seed, 'machinery', state.clock.day, 'infrastructure:' + assetId, 0)`.
  The Night roll includes `clock.yearIndex`
  (`infrastructure-night:${yearIndex}:${asset.id}`), but the inspection does
  not, so inspecting the same asset on the same day-of-year in different
  years repeats the identical draw (correlated failure outcomes).
- **Source:** `infrastructure-assets.ts#inspectInfrastructureAsset` (1094–1102);
  contrast `advanceInfrastructureNight` (3400–3406).
- **Fix:** Include `state.clock.yearIndex` in the coordinate, e.g.
  `infrastructure:${clock.yearIndex}:${assetId}`.
- **Positive regression:** year 0 and year 1 inspections on the same day with
  the same seed return independent draws.
- **Negative regression:** the same day/asset in one year still replays
  identically.

## GATE-15 — Docs overstate realized gate theft uplift (Low)

- **Problem:** `lat.md/land-water.md` says `THEFT_UPLIFT_BY_ASSET` "adds 0.35
  for a failed fence and 0.2 for a failed gate". Because `theftUpliftForKind`
  multiplies by `(1 − infrastructureKindFactor)` and the gate kind floor is
  `0.7`, a failed gate actually adds only `0.06` (1.0 → 1.06). The `gates`
  desk publishes the realized `gateUpliftPct: 6`, so the agent-facing readout
  is correct while the doc is misleading.
- **Source:** `lat.md/land-water.md#Farm security`; `farm-security.ts` (76–93,
  101–107); `observe-views.ts:4144` (`gateUpliftPct`).
- **Fix:** Reword the doc to say the table value is scaled by the condition
  factor and the realized failed uplift is `0.06` for gate (0.14 for fence), or
  raise the realized uplift in code if 0.2 was intended.
- **Positive regression:** doc value and `theftUpliftForKind(state,'gate')`
  agree for a failed gate.
- **Negative regression:** a healthy gate still reports uplift 0.

## GATE-16 — Flood exposure can reach 25%, not 15% (Low)

- **Problem:** `MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15` is the base cap, but
  `applyFloodAssetExposure` uses `exposurePctFor(fieldId)`, which adds
  `floodRunoffExposureBonusPct(state, fieldId)` up to
  `FLOOD_RUNOFF_EXTRA_DAMAGE_MAX_PCT = 10`. An unprotected gate (or any asset)
  on a field with persisted drainage-runoff stamps can lose up to 25 condition
  points in one flood night, exceeding the 15% the audit prompt assumes.
- **Source:** `src/farmbench/engine/infrastructure-assets.ts#applyFloodAssetExposure`
  (1940–1969; constants 133, 136), `#floodRunoffExposureBonusPct`.
- **Fix:** Either expose the runoff bonus as a separate documented budget
  (`flood runoff exposure +X%`) in status/notes so the 15% base is not read as
  the effective cap, or fold the bonus into `MAX_FLOOD_EXPOSURE_DAMAGE_PCT`.
- **Positive regression:** an asset with no runoff stamps loses exactly the
  base 15% at severity 1; one with runoff stamps loses the base plus the
  documented bonus (≤25%).
- **Negative regression:** a protected or already-stamped asset takes no
  flood damage; a replay of the same flood event id is a no-op.



---

## Implementation status (2027-01-02)

Re-derived against the current tree and closed every finding. Every item is
**Implemented and verified** by the targeted regression suite
`tests/unit/gate-entity-readiness.test.ts` (20 tests, passing) and by the
shared suites re-run in this pass (`tests/unit/fence-entity-readiness.test.ts`
and `tests/unit/ditch-entity-readiness.test.ts`, 45 tests, passing). Nothing is
blocked.

| ID | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| GATE-01 | High | Implemented and verified (already in tree; confirmed) | `infrastructure-service.ts#infrastructureDueOrigin` / `#infrastructureOverdueDays` / `#infrastructureDaysUntilDue` | GATE-01 tests: on-time day-140 inspection → year1 day1 `overdueDays 0` / `daysUntilDue 139`; year1 day141 `overdueDays 1`; never-inspected day141 `overdueDays 1` |
| GATE-02 | High | Implemented and verified | `farm-security.ts#THEFT_DETERRENCE_BY_ASSET` adds `gate: 0.2`; `lat.md/land-water.md` | GATE-02 tests: healthy gate lowers theft factor, failed gate raises it, gate-only expected avoided loss ≥ 10,000c/yr |
| GATE-03 | Medium | Implemented and verified (already in tree; confirmed) | `infrastructure-assets.ts#advanceInfrastructureNight` monthly wear (`INFRASTRUCTURE_MONTHLY_WEAR_PCT`) | GATE-03 tests: day-30 Night tick lowers condition < 100; day-1 fresh gate still 100 |
| GATE-04 | Medium | Implemented and verified (already in tree; confirmed) | `registry/infrastructure.ts#get_infrastructure_status` and `observe-views.ts#projectInfrastructureView` use `infrastructureDaysUntilDue` | GATE-04 test: status, `assets` and `gates` agree on signed `daysUntilDue` / `overdueDays` at year1 day10 |
| GATE-05 | Medium | Implemented and verified (already in tree; confirmed) | `crop-operations.ts#applyFieldOperationCompletion` → `applyInfrastructureConstruction` | GATE-05 test: construct completion +10 once, emits `INFRASTRUCTURE_CONSTRUCTED`, replay is a no-op |
| GATE-06 | Medium | Implemented and verified | `registry/infrastructure.ts#get_infrastructure_status` `constructAvailable`/`constructEnablingTool` (`buy_machine`); `start_work_order` refuses `NO_CAPABLE_EQUIPMENT` with an enabling tool | GATE-06 test: opening fleet reports `constructAvailable:false`, `constructEnablingTool:'buy_machine'` |
| GATE-07 | Medium | Implemented and verified (already in tree; confirmed) | `agronomy.ts` reads `field.infrastructureServiceFactor`; `infrastructure-service.ts#applyInfrastructureServiceDerates` persists it | GATE-07 test: a failed field-scoped gate persists the field factor < 1 |
| GATE-08 | Medium | Implemented and verified | `infrastructure-service.ts#infrastructureFieldGate` + `infrastructure-assets.ts#infrastructureBlocksField` include a failed field-scoped `gate` (unscoped gate stays pasture-only); `lat.md/land-water.md` | GATE-08 tests: `FIELD_BLOCKED_BY_GATE` + scheduler pause, construct order exempt, repair clears; unscoped gate does not block crop work |
| GATE-09 | Medium | Implemented and verified (already in tree; confirmed) | `infrastructure-assets.ts#inspectInfrastructureAsset` returns `failed: asset.failed === true` | GATE-09 test: re-inspection of a failed gate returns `failed:true` and no second −15 |
| GATE-10 | Medium | Implemented and verified (already in tree; confirmed) | `housing.ts#validatePastureAssignment` returns `failedAssetIds`/`failedKinds` | GATE-10 test: `PASTURE_ASSET_FAILED` carries the gate id, kind and `repair_infrastructure_asset` |
| GATE-11 | Low | Implemented and verified (already in tree; confirmed) | `registry/infrastructure.ts#dispose_infrastructure_asset` calls `applyInfrastructureServiceDerates` | GATE-11 test: disposing a failed gate restores the field service factor to 1 |
| GATE-12 | Low | Implemented and verified | `observe-alerts.ts` `NOTICE_TOOL_BY_CODE` adds `INFRASTRUCTURE_CONSTRUCTED`; `MEDIUM_SEVERITY_NOTICE_CODES` adds `INFRASTRUCTURE_INSPECTION_DUE`; `noticeSeverity`/`mappedNoticeTool` are prefix-aware for `INFRASTRUCTURE_FAILED_` | GATE-12 test: inspection-due medium, constructed maps to `get_infrastructure_status`, failed-gate high |
| GATE-13 | Low | Implemented and verified | `observe-views.ts#projectInfrastructureView` assets row adds `serviceFactor`, `lastInspectedDay`, `lastInspectedYearIndex` (`overdueDays`/`repairCostCents`/`enablingTool` already present) | GATE-13 test: assets row mirrors the status projection fields |
| GATE-14 | Low | Implemented and verified (already in tree; confirmed) | `infrastructure-assets.ts#inspectInfrastructureAsset` draw phase `infrastructure:${yearIndex}:${assetId}` | GATE-14 test exercises the year-scoped stamp; the draw coordinate is covered by the fence/ditch suites |
| GATE-15 | Low | Implemented and verified | `lat.md/land-water.md` reworded to the condition-scaled realized uplift (0.06 gate, 0.14 fence) | GATE-15 test: `theftUpliftForKind` failed gate ≈ 0.06, healthy 0 |
| GATE-16 | Low | Implemented and verified (already in tree; confirmed) | `infrastructure-assets.ts#applyFloodAssetExposure` `exposurePctFor` capped at `MAX_FLOOD_EXPOSURE_DAMAGE_PCT` (15) | GATE-16 test: runoff stamps still cap gate flood loss at 15% |

### Intentional behavior changes

- A healthy `gate` now earns a 0.2 theft deterrence share
  (`THEFT_DETERRENCE_BY_ASSET`), so a registered gate is no longer a pure
  liability and absence leaves the factor at 1.
- A failed field-scoped `gate` now blocks crop/field work on its field
  (work-order creation, scheduler pause and `get_infrastructure_status.blockingCode`
  all use `FIELD_BLOCKED_BY_GATE`); an unscoped gate still blocks pasture only.
  A `construct_infrastructure` order bound to the failed gate stays bookable.
- `lat.md/land-water.md` now documents the condition-scaled realized uplift and
  the gate's positive deterrence share.

### Artifacts affected

`THEFT_DETERRENCE_BY_ASSET` now includes `gate`, so any golden/reference state
containing a healthy gate asset has a lower `theftDeterrenceFactor`.
`infrastructureBlocksField`/`infrastructureFieldGate` now include field-scoped
gates, so a field with a failed field-scoped gate is blocked. Observation
`infrastructure.assets` rows gained `serviceFactor`, `lastInspectedDay` and
`lastInspectedYearIndex`. Golden/reference artifacts were not recomputed in
this pass per the task constraints.
