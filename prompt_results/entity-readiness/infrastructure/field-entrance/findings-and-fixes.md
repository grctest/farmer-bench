# Field entrance - findings and fixes

Ranked Critical / High / Medium / Low. No Critical or High findings: the
core register -> inspect -> fail -> block -> repair -> NAV loop is wired in
source. Severities reflect source-verified behaviour, not a runtime probe.

---

## F-FIELD-ENTRANCE-1 - Stale prompt/doc references to moved symbols

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbols:** `infrastructureDueDay` lives at `infrastructure-service.ts:47`
  (re-exported through `infrastructure-assets.ts:23-46`); the infrastructure
  observation projection **does** include an `assets` array at
  `observe-views.ts:1873-1881`; `power.availabilityFactor` **has** a producer at
  `power-system.ts:202-208`.
- **Why it matters:** the prompt's "current implementation notes" tell the
  auditor to re-report these as open/gap; acting on them wastes work and would
  produce false findings.
- Re-verified: `infrastructure-service.ts:47`, `observe-views.ts:1873-1881`,
  `power-system.ts:198-211` (source-verified). The power bucket is opt-in via
  `powerAvailabilityBucketEnabled(state.runConfig)`.
- **Fix:** update the prompt notes (not source) to the current locations.
- **Positive regression:** locate each symbol with a fresh search and confirm it
  resolves before reporting.
- **Negative regression:** do not claim "no assets array" or "no availability
  producer" without re-grepping current source.

## F-FIELD-ENTRANCE-2 - Construct work order is blocked by the failure it repairs

- **Severity:** Medium
- **Evidence class:** source-verified
- **Symbols:** `createOperationWorkOrder` sets the order `fieldId` from the
  asset (`registry-work-orders.ts:407-433`); scheduler pauses on
  `infrastructureBlocksField(state, order.fieldId)` (`scheduler/index.ts:894`,
  `1157`); infrastructure construction is applied only by the later
  `repair_infrastructure_asset` call (`crop-operations.ts:1542-1550`,
  `infrastructure.ts:294-325`).
- **Why it matters:** a correct agent that starts a `construct` order for a
  failed, field-scoped field entrance gets it paused by that same field entrance, so the
  advertised construct-restore path is unreachable without a workaround.
- **Fix:** exempt `construct` orders whose `effectData.kind ===
  'construct_infrastructure'` and `assetId` matches the blocking asset from the
  `infrastructureBlocksField` pause (or apply `applyInfrastructureConstruction`
  on completion in `applyFieldOperationCompletion`). Alternatively require the
  caller to pass a distinct field and document it.
- **Positive regression:** register a field-scoped field entrance, force it failed,
  start a `construct` order on that field, advance: the order must run and the
  asset condition must rise (via completion or the follow-up repair).
- **Negative regression:** a failed field entrance must still pause an unrelated tillage
  order on the same field.

## F-FIELD-ENTRANCE-3 - General field service derate persisted but never consumed

- **Severity:** Medium
- **Evidence class:** source-verified
- **Symbols:** writer `applyInfrastructureServiceDerates`
  (`infrastructure-service.ts:274-279`); the property
  `FieldState.infrastructureServiceFactor` (`infrastructure-service.ts:20-24`)
  has no reader anywhere in `src/farmbench`. The drainage derate reaches
  production only via `effectiveDrainageCoefficientMmPerDay`
  (`tile-drainage.ts:194`), which returns 0 when no tile is installed
  (`tile-drainage.ts:189`).
- **Why it matters:** in the standard opening scenario (no tile drainage), a
  failed field entrance changes production only through work blocking, not through any
  drainage/service effect. The claimed "general derate" is dead state.
- Re-verified: grep `infrastructureServiceFactor` finds only the declaration
  (`infrastructure-service.ts:20-24`), the writer (`:273-280`) and status-tool
  reads of the *function*; nothing reads `field.infrastructureServiceFactor`
  (source-verified). The tile-drainage consumer reads `field.drainage.assetServiceFactor`
  (`tile-drainage.ts:194`).
- **Fix:** either consume `field.infrastructureServiceFactor` in an agronomy
  work-window/trafficability read, or remove it and document that service is
  tile-drainage-only.
- **Positive regression:** with a failed field entrance on a field with no tile, an
  agronomy operation's effective service must be measurably reduced.
- **Negative regression:** a healthy field entrance leaves the factor at 1 and changes
  nothing.

## F-FIELD-ENTRANCE-4 - Pasture/housing gate blocks on unrelated failed assets

- **Severity:** Medium
- **Evidence class:** source-verified
- **Symbols:** `validatePastureAssignment` -> `failedInfrastructureKinds`
  (`housing.ts:515`); `failedInfrastructureKinds` does not filter
  `DRAINAGE_ASSET_KINDS` (`infrastructure-assets.ts:1203-1214`), unlike
  `infrastructureBlocksField` (`1216-1226`). It returns enabling tool
  `repair_infrastructure` (`housing.ts:520`), which is not a registered tool
  (the registered name is `repair_infrastructure_asset`).
- **Why it matters:** a failed opening `grain_bin`/`silo` (unscoped) blocks
  pasture assignment on every field, and the suggested tool cannot be called.
- **Fix:** filter the housing gate to access/drainage kinds (or the specific
  service kinds housing cares about) and return
  `enablingTool: 'repair_infrastructure_asset'`.
- **Positive regression:** a failed grain bin must not block pasture
  assignment; a failed field entrance on the field must.
- **Negative regression:** an unknown enabling tool must fail the
  enabling-tool integrity check.

## F-FIELD-ENTRANCE-5 - No age/use condition decay; two failure semantics

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbols:** inspection marks failed without condition loss
  (`infrastructure-assets.ts:901-913`); Night failure loses 15 points
  (`3129`); no other passive wear exists.
- **Why it matters:** a lucky, uninspected field entrance can stay at 100% forever, so
  "decaying physical state" is only stochastic. Inspection and Night failure
  disagree on whether a failure costs condition.
- **Fix:** document the intended model, or apply one consistent penalty on both
  failure paths and add a small age-based wear in `advanceInfrastructureNight`.
- **Positive regression:** an asset left uninspected for a year must show a
  deterministic condition reduction independent of draws.
- **Negative regression:** a fully healthy, inspected asset must not lose
  condition from an inspection that passes.

## F-FIELD-ENTRANCE-6 (Low, numbers corrected) - Failure write-down and repair cost double-count

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbols:** NAV subtracts both condition scaling and `repairCostCents` on
  failure (`scoring-nav-helpers.ts:38-44`); repair charges exactly
  `repairCostCents` and restores condition to 100 (`infrastructure-assets.ts:964-1021`).
- **Why it matters:** repairing a failed asset raises net worth by
  `condition-loss + repairCost` while costing `repairCost` cash (e.g. +300c asset
  for 150c cash at 15% condition loss). It requires a failure, so it is a
  one-time asymmetry rather than a repeatable mint.
  **Correction (enhancement pass):** the example is 100x too small. At the
  100_000c registration basis, a 15% condition loss is 15_000c and
  `repairCostCents` is 15_000c, so repair raises NAV by 30_000c for 15_000c cash.
  Re-verified: `scoring-nav-helpers.ts:35-48`, `infrastructure-assets.ts:964-1021` (source-verified).
- **Fix:** make the failure write-down equal the condition loss, or make repair
  cost equal the total write-down, so repair is NAV-neutral.
- **Positive regression:** repairing a failed asset must leave net worth
  unchanged (cash down == asset up).
- **Negative regression:** a failed asset must still be worth less than a
  healthy one of the same condition.

## F-FIELD-ENTRANCE-7 - Due-day override and same-day id collision at the engine seam

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbols:** `addInfrastructureAsset` accepts `dueDay ?? infrastructureDueDay`
  (`infrastructure-assets.ts:736`) bounded only 1-365
  (`2976-2983`); the tool forces the engine due day
  (`infrastructure.ts:175`); default id `${kind}-${day}` (`infrastructure.ts:134`)
  collides for two same-kind registrations on one day (`infrastructure-assets.ts:723-725`).
- **Why it matters:** internal callers can forge a longer due day, and an agent
  registering two field entrancees on one day gets a bare `VALIDATION_ERROR`.
- **Fix:** clamp `dueDay` to `infrastructureDueDay(kind)` inside
  `addInfrastructureAsset`; derive a unique default id or require `assetId`.
- **Positive regression:** registering two field entrancees on the same day yields two
  unique assets.
- **Negative regression:** passing `dueDay:365` for a field entrance must not extend its
  due day beyond 180.

## F-FIELD-ENTRANCE-8 - Prompt attributes infrastructure restore to a structure-only helper

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbols:** `applyStructureConstruction` is structure-only
  (`infrastructure-assets.ts:1439-1558`); infrastructure uses
  `applyInfrastructureConstruction` (`1031-1117`); completion is not automatic
  (`crop-operations.ts:1543`).
- **Why it matters:** misleads the audit into crediting the wrong path; the agent
  must know a second repair call is required.
- Re-verified: `applyStructureConstruction` spans `infrastructure-assets.ts:1439-1560`
  (not `:1558`); `applyInfrastructureConstruction` is `:1031-1117`;
  `crop-operations.ts:1542-1543` returns the state unchanged for
  `construct_infrastructure` (source-verified).
- **Fix:** update the prompt; expose the required follow-up in the work-order
  completion notice.
- **Positive regression:** a completed `construct_infrastructure` order tells
  the agent to call `repair_infrastructure_asset` with the order id.
- **Negative regression:** a `construct_structure` order must not touch a
  field entrance.

## F-FIELD-ENTRANCE-9 - Observation projection omits recovery fields

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbols:** `projectInfrastructureView` maps only id/kind/condition/due/failed
  (`observe-views.ts:1873-1881`); `get_infrastructure_status` carries the rest
  (`infrastructure.ts:361-415`).
- **Why it matters:** an agent reading only `buildObservation` sees no
  overdueDays/enablingTool/serviceFactor and must know to call the status tool.
- Re-verified: `projectInfrastructureView` is `observe-views.ts:1821` and emits
  the thin asset rows at `:1873-1881` (source-verified).
- **Fix:** add `overdueDays`, `enablingTool`, `serviceFactor` and `fieldId` to
  the projection.
- **Positive regression:** the observation view for a failed field entrance names the
  repair tool.
- **Negative regression:** the projection must stay bounded (no full asset dump
  per tick).

## F-FIELD-ENTRANCE-10 - No fixed-seed entity economics / no second-year proof

- **Severity:** Low
- **Evidence class:** source-verified (absence)
- **Symbols:** opening scenario has only `grain_bin`/`silo`
  (`scenario.ts:195-201`); no field entrance economics artifact exists.
- **Why it matters:** the loop is entirely opt-in and unverified end to end; no
  profitability can be claimed.
- **Fix:** add a fixed-seed scripted scenario registering a field entrance, inspecting on
  the 180-day clock and repairing after a forced storm, asserting NAV and cash
  reconciliation across two years.
- **Positive regression:** the scenario reaches terminal state with invariants
  holding at the year boundary.
- **Negative regression:** the scenario must fail if the drainage derate does
  not change the field's effective coefficient.

---

## New findings (enhancement pass)

## NEW-01 - Registration persists state the invariant rejects (capacity and field id unchecked)

- **Severity:** Medium
- **Evidence class:** source-verified
- **Symbols:** `register_infrastructure_asset` accepts any `fieldId` and does no
  capacity check (`tools/registry/infrastructure.ts:134-176`);
  `addInfrastructureAsset` neither checks `MAX_INFRASTRUCTURE_ASSETS` nor that
  `fieldId` exists (`infrastructure-assets.ts:708-748`, const `:280`); the
  invariant then throws (`infrastructure-assets.ts:2952`, `:2969-2973`).
- **Why it matters:** a 101st registration or a typo'd field id is accepted by
  the handler, then rejected by the dispatcher's post-tool invariant sweep as a
  generic `VALIDATION_ERROR` with `reason: 'INVARIANT_VIOLATION'`
  (`runner/dispatcher.ts:1518-1534`). No cash is committed (the run state is not
  updated on rejection), but the agent gets no specific cause and loses a round.
  A direct engine caller (tests, scenario scripts) can still trip
  `runTick`'s invariant check (`engine/tick.ts:117`).
- **Fix:** in `addInfrastructureAsset`, reject when
  `assets.length >= MAX_INFRASTRUCTURE_ASSETS`, and in
  `register_infrastructure_asset` reject a non-empty `fieldId` that is not in
  `state.fields` with a specific `VALIDATION_ERROR`. Both are already mapped
  from `RangeError` to `VALIDATION_ERROR` by the handler's catch
  (`infrastructure.ts:197-203`).
- **Positive regression:** register #101 with 100 assets present, or register
  with `fieldId: 'nope'` -> specific `VALIDATION_ERROR`, cash unchanged, asset
  count unchanged, invariant still passes.
- **Negative regression:** registering 100 assets, or a valid field id, still
  succeeds and `assertInfrastructureState` passes.

## NEW-02 - Overdue days ignore the inspection day

- **Severity:** Medium
- **Evidence class:** source-verified
- **Symbols:** `infrastructureOverdueDays` (`infrastructure-service.ts:103-115`)
  derives the origin from `lastInspectedYearIndex`/`registeredYearIndex` only.
  `lastInspectedDay` is written (`infrastructure-assets.ts:905`, `:952`, `:981`)
  and validated (`:2992-2999`) but never read (grep `lastInspectedDay`).
- **Why it matters:** after a late inspection (e.g. day 240 with `dueDay` 180)
  `overdueDays` stays at 60 for the rest of the year, so
  `get_infrastructure_status` and the next inspection's risk
  (`((100-condition)/100)*0.3 + overdue*0.002`, `infrastructure-assets.ts:890-893`)
  both act as if the asset were still overdue immediately after a passed
  inspection. At the year boundary the year term over-counts by the inspection
  day-of-year. The Night pass is only partly shielded because it skips assets
  inspected this year (`infrastructure-assets.ts:3108-3109`).
- **Fix:** include the origin day:
  `elapsed = (yearIndex - originYear) * 365 + day - originDay` with
  `originDay = lastInspectedDay ?? 0`, then `overdue = max(0, elapsed - dueDay)`.
  Keep the never-inspected fallback so Night risk still accrues.
- **Positive regression:** inspect on day 240 (due 180) -> `overdueDays` is 0
  immediately after, and does not jump by 365 at the next year boundary.
- **Negative regression:** a never-inspected asset registered in year 0 is still
  overdue and still accrues Night risk; legacy assets without a day stamp keep
  the old behaviour.

## NEW-03 - Storm notice reports 0c write-down for asset-only damage

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbols:** `applyStructureWeatherDamage` accumulates `writeDownCents` only
  for structures (`infrastructure-assets.ts:1276-1279`) while assets are
  damaged at `:1321-1329`; the notice prints `${writeDownCents}c write-down`
  (`:1356-1358`). The flood notice (`:1827-1828`) prints no write-down at all.
- **Why it matters:** when a storm damages only an infrastructure asset, NAV
  (condition-priced, `scoring-nav-helpers.ts:35-48`) falls but the notice says
  "0c write-down", which is materially misleading observability.
- **Fix:** value each damaged asset's condition loss
  (`infrastructureRegistrationCostCents(kind) * damagePct / 100`, or the
  before/after `infrastructureAssetNavValueCents` delta) into `writeDownCents`,
  or explicitly say the figure is structures-only.
- **Positive regression:** a storm that damages only a field entrance reports a
  positive write-down matching the NAV delta.
- **Negative regression:** a storm with no exposed assets reports 0 and does not
  change NAV.

## Enhancement pass summary

| Finding | Disposition |
| --- | --- |
| F-FIELD-ENTRANCE-1 | Confirmed (re-verified) |
| F-FIELD-ENTRANCE-2 | Confirmed (re-verified) |
| F-FIELD-ENTRANCE-3 | Confirmed (re-verified) |
| F-FIELD-ENTRANCE-4 | Confirmed (re-verified) |
| F-FIELD-ENTRANCE-5 | Confirmed (re-verified) |
| F-FIELD-ENTRANCE-6 | Corrected (example numbers 100x too small; severity Low unchanged) |
| F-FIELD-ENTRANCE-7 | Confirmed (re-verified) |
| F-FIELD-ENTRANCE-8 | Confirmed (range corrected to `:1439-1560`) |
| F-FIELD-ENTRANCE-9 | Confirmed (re-verified) |
| F-FIELD-ENTRANCE-10 | Confirmed (absence re-verified) |
| NEW-01 | New (Medium) |
| NEW-02 | New (Medium) |
| NEW-03 | New (Low) |

Counts: 9 confirmed, 1 corrected, 0 invalidated, 3 new. Fix dispositions:
F-FIELD-ENTRANCE-2's completion branch is the same fix as fence `F-04`; the pause
exemption and the completion effect are both needed (fix once in the shared
completion path, not per entity). F-FIELD-ENTRANCE-4's fix must not be narrowed
to drainage-only: `lat.md/land-water.md:73` documents that failed fences/gates
refuse pasture assignment, so keep fence/gate in the housing gate while
excluding storage kinds. All other fixes are valid as written. No fix adds a
new price authority or touches another report's exclusive symbol.
