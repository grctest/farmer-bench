# Findings and fixes — fence

Re-derived from the current tree on 2026-12-29 for
`prompts/plan-prompt/infra-05-fence.md`. Evidence classes used:
`source-verified` (read in this pass), `committed-artifact` (existing tests or
reports, not re-executed), and `historical` (changelog or prior-audit statement).
No `runtime-probed` claim is made (no operator authorization).

Ranking: **Critical** = core-loop blocker, state corruption, harness crash or
money mint; **High** = advertised capability dead, materially misleading,
economically exploitable or major compliance gap; **Medium** = partial mechanic,
hidden state or material agent friction; **Low** = localized schema/document/
helper drift.

## Summary

| ID | Severity | Summary | Evidence |
|---|---|---|---|
| FENCE-01 | High | Annual overdue clock never resets after an on-time inspection; next due date reads 365 days overdue (73% Night risk) | source-verified |
| FENCE-02 | High | Opening `perimeter_fence` structure and paddock `fenceOk` are parallel fence books, unlinked to the registrable `fence` asset | source-verified |
| FENCE-03 | High | Fence economics negative: 100,000c + 15,000c/repair vs ≤17.5c/yr expected theft reduction; no positive service | source-derived arithmetic |
| FENCE-04 | Medium | No passive condition decay; a healthy fence's inspection risk is exactly 0 | source-verified |
| FENCE-05 | Medium | A completed `construct_infrastructure` order mutates nothing; condition gain needs a second `repair_infrastructure_asset` call | source-verified |
| FENCE-06 | Medium | Construct path unreachable with the opening fleet (no `construct`-capable machine; skid loader 3,000,000c) and not hinted | source-verified |
| FENCE-07 | Medium | `field.infrastructureServiceFactor` is persisted by `applyInfrastructureServiceDerates` but has no reader | source-verified |
| FENCE-08 | Medium | `get_infrastructure_status.daysUntilDue` is naive and clamps to 0; `observation.infrastructure.assets` rows omit overdue/enabling/repair fields | source-verified |
| FENCE-09 | Medium | Failed-fence pasture refusal (`PASTURE_ASSET_FAILED`) names the repair tool but not the failed asset id or kind | source-verified |
| FENCE-10 | Medium | Storm pass targets every infrastructure asset (`assetIds` = all assets); flood exposure can reach 25%, not the published 15% | source-verified |
| FENCE-11 | Low | Re-inspecting an already-failed fence can return `OK { failed:false }` while state stays failed | source-verified |
| FENCE-12 | Low | Local drift: default-id collision, dispose skips derate, construct keeps notice stamp, notice-code map gaps, event write-down excludes assets, inspection RNG not year-scoped | source-verified |

---

## FENCE-01 — Annual overdue clock does not reset after an inspection (High)

**Where:** `src/farmbench/engine/infrastructure-service.ts#infrastructureOverdueDays`
and `#infrastructureDaysUntilDue` (lines 87–118); consumers
`inspectInfrastructureAsset` (`infrastructure-assets.ts` 1085),
`advanceInfrastructureNight` (3395), `get_infrastructure_status` and
`projectAssetWatch`.

**What happens:** `origin` is `lastInspectedYearIndex ?? registeredYearIndex` and
`overdue = max(0, (clock.yearIndex − origin) × 365 + clock.day − dueDay)`.
A fence registered on year 0 day 1 with `dueDay = 140` is inspected on year 0
day 140 (`overdue = 0`, safe). On year 0 day 141 the helper reports 1 day
overdue and the status tool flips its enabling tool back to
`inspect_infrastructure_asset`. On the next crop year's day 140 the helper
reports 365 days overdue, so the Night failure roll uses
`risk = min(0.9, 0 + 365 × 0.002) = 0.73` — a 73% chance per night, making an
annual 140-day inspection cycle effectively unmaintainable. A fence registered
after day 140 (e.g. day 200) is immediately 60 days overdue (12% risk that
night). The committed test `F-05` pins the cumulative arithmetic, not a
recurring deadline.

**Fix:** model `dueDay` as a recurring annual deadline in the single helper:
advance the deadline by one year when the last inspection occurred in the same
crop year at or before `dueDay`:
`deadline = ((lastInspectedYearIndex ?? registeredYearIndex) + 1) * 365 + dueDay`
once that inspection has satisfied the year's due day; otherwise keep
`anchorYear * 365 + dueDay`. `infrastructureDaysUntilDue` must return
`deadline − clockAbsoluteDay` (negative when overdue). Use the same helper in
`inspectInfrastructureAsset`, `advanceInfrastructureNight`,
`get_infrastructure_status` and `projectAssetWatch`.

- **Positive regression:** register a fence on year 0 day 1, inspect on day 140,
  advance to day 141 → `overdueDays === 0`, `daysUntilDue === 364`; inspect again
  on year 1 day 140 with `conditionPct 100` → failure probability 0 and
  `overdueDays === 0` before the draw.
- **Negative regression:** a fence never inspected keeps accumulating overdue
  across the year boundary (year 1 day 140 still reports ~365 and a >0 risk), so
  the fix does not erase neglect.

---

## FENCE-02 — Parallel fence books: structure, paddock flag, inventory asset (High)

**Where:** `src/farmbench/engine/scenario.ts` (`perimeter_fence` structure, line
154); `src/farmbench/engine/farm-security.ts#theftExposureFactor` (reads only
`extendedSystems.infrastructure.assets`); `src/farmbench/engine/housing.ts`
(paddock `fenceOk`, `isFenceDown` line 689) and `fence_check`
(`registry/housing.ts` 1130, `FENCE_REPAIR_COST_CENTS = 1,500`).

**What happens:** three independent fence models exist; none is linked:
1. The opening `perimeter_fence` structure (condition 60) has a resale value and
   takes storm damage, but `structureProvidesService` is only called for
   barn/shed and the theft path never reads structures — so it has no theft
   effect.
2. The paddock `fenceOk` boolean gates rotation (`FENCE_DOWN`, 1,500c repair)
   and is never written by a fence asset failure.
3. `register_infrastructure_asset kind=fence` creates a new unlinked inventory
   asset that is the only fence with theft consequence and the only one that can
   block pasture.

**Fix:** link the opening `perimeter_fence` structure to a `fence` inventory
asset (`structure.infrastructureAssetId = 'perimeter_fence'`, seed the asset with
`kind:'fence'`), and make the paddock `fenceOk` derived from the field-scoped
fence asset state (or retire the duplicate flag). Add the structure→asset link
to the theft path so a damaged opening fence raises exposure.

- **Positive regression:** storm-damage the opening fence (condition ≤ 20) →
  `theftExposureFactor > 1` and `fence_check` reports down; repair restores
  both.
- **Negative regression:** a healthy opening fence leaves exposure 1.0 and
  `fence_check OK`; registering a fence does not create a second, separate
  fence in NAV.

---

## FENCE-03 — Fence economics are negative (High, economic)

**Where:** `infrastructureRegistrationCostCents('fence')` = 100,000c;
`register_infrastructure_asset` repair = 15,000c; `THEFT_UPLIFT_BY_ASSET.fence =
0.35`; catalog `events.json` `theft` annual probability 0.05, severity low
(`theftNight` base 2,500c); `validatePastureAssignment` requires no fence.

**What happens:** the only live benefit is the theft differential:
`0.05 × 2,500c × 0.14 = 17.5c/yr` expected. A fence confers no field access,
storage, housing or power service. Registering a fence is strictly dominated by
not registering it (and `dispose_infrastructure_asset` removes one at no cash
cost). One repair (15,000c) is ~857× the annual benefit; the registration
(100,000c) is ~5,700×.

**Fix (design):** either give the fence a real economic service (e.g. make
pasture assignment/grazing require a healthy fence asset, or let a failed fence
raise wildlife/predation loss), or re-price registration and/or the theft uplift
inside the effective range. Any change must keep the theft multiplier bounded
(`theftDeterrenceBreakdown` clamps to 0.05..1).

- **Positive regression:** over a seeded year with a theft event, the fence's
  expected loss reduction is material relative to its registration and repair
  cost.
- **Negative regression:** skipping registration remains legal and does not
  create an exploit (no free service without the asset).

---

## FENCE-04 — No passive condition decay (Medium)

**Where:** `src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight`
and `#inspectInfrastructureAsset`.

**What happens:** `conditionPct` only moves on a failed inspection/Night roll
(−15), storm/flood damage, or restoration. A fence at 100 inspected every year
has `inspection risk = ((100−100)/100)×0.3 + overdue×0.002 = 0` (when overdue
is fixed), so condition never degrades in a normal year.

**Fix:** add a bounded annual/nightly wear term to
`advanceInfrastructureNight` (e.g. a published `INFRASTRUCTURE_ANNUAL_WEAR_PCT`
applied once per crop year, using the existing `yearIndex` stamps), or document
that infrastructure condition is event-only and make the inspection risk use a
fixed baseline for never-serviced assets.

- **Positive regression:** a fence left uninspected/unrepaired for a year loses
  a small bounded amount of condition; the next inspection sees a non-zero risk.
- **Negative regression:** a freshly registered fence stays at 100 through its
  first season with zero risk, and the invariant still bounds 0..100.

---

## FENCE-05 — Completed `construct_infrastructure` work order is inert (Medium)

**Where:** `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`
(1645–1663); `registry/infrastructure.ts` 344–410;
`src/farmbench/engine/infrastructure-assets.ts#applyInfrastructureConstruction`
(1241–1335).

**What happens:** completion handles `construct_structure` only. A
`construct_infrastructure` order (created by `start_work_order operation=construct
assetId=<fence>`) completes with no state change and no notice. The condition
gain is only applied when the agent separately calls
`repair_infrastructure_asset(assetId, work_order_id=<order>)`, which is not
named on completion.

**Fix:** in `applyFieldOperationCompletion`, call
`applyInfrastructureConstruction` for `construct_infrastructure` (idempotent on
`workOrderId`, one gain per crop year) and emit the
`INFRASTRUCTURE_CONSTRUCTED` notice there; keep the `repair_infrastructure_asset`
claim as an idempotent alternative.

- **Positive regression:** complete a bound `construct` order → condition rises
  by exactly 10 and the asset is cleared from failed when the new condition
  exceeds 20; the second submission of the same order is a no-op.
- **Negative regression:** a failed/cancelled order grants no condition and no
  cash.

---

## FENCE-06 — Construct recovery path unreachable from opening state (Medium)

**Where:** `src/farmbench/engine/scheduler/machine-capability.ts` 1110–1135;
`src/farmbench/catalog/data/equipment.json` `starting_fleet`; `get_infrastructure_status`
`enablingTool`.

**What happens:** activating a construct order requires the bound machine's own
catalog `capabilities` to include `'construct'`. The standard opening fleet has
no such machine (the skid loader costs 3,000,000c), and neither the status tool
nor the failure notice hints at `start_work_order`/`buy_machine`. The only
reachable recovery for a fence is the 15,000c direct repair.

**Fix:** either surface the construct path in `get_infrastructure_status` (and
the craft/repair notice) with the `buy_machine` enabling tool when the fleet
lacks a constructor, or provide a hired-contractor construct path; otherwise
document that direct repair is the only path for non-structure assets.

- **Positive regression:** from the standard opening, an agent following the
  status/notice enabling tools can reach a working repair path (direct repair
  today, construct once a constructor is owned).
- **Negative regression:** an agent without a constructor still fails closed
  (`NO_CAPABLE_EQUIPMENT`) rather than receiving a phantom condition gain.

---

## FENCE-07 — `field.infrastructureServiceFactor` has no reader (Medium)

**Where:** `src/farmbench/engine/infrastructure-service.ts#fieldInfrastructureServiceFactor`
and `#applyInfrastructureServiceDerates` (254–295).

**What happens:** the derates writer persists
`field.infrastructureServiceFactor` on every inventory mutation, but an `rg`
over `src/` finds no reader outside the writer. Only the drainage-specific
`field.drainage.assetServiceFactor` is consumed (by tile drainage). A degraded
fence changes no persisted service that any live read consumes, apart from the
theft multiplier and the pasture block (which read the asset directly).

**Fix:** give the general field derate a live consumer (e.g. field-work quality
or `validatePastureAssignment`), or stop persisting the dead field and rely on
`infrastructureKindFactor` at the read sites.

- **Positive regression:** a failed field-scoped fence lowers a persisted
  service value that a live tool/read consumes.
- **Negative regression:** with no infrastructure assets, the field factor is 1
  and the state hash is unchanged.

---

## FENCE-08 — Due-countdown drift and observation omissions (Medium)

**Where:** `src/farmbench/tools/registry/infrastructure.ts` 458–471;
`src/farmbench/engine/observe-views.ts` 4098–4123.

**What happens:** `get_infrastructure_status` computes
`daysUntilDue: Math.max(0, asset.dueDay - state.clock.day)` (naive, clamps at 0)
while `overdueDays` uses the year-aware helper; `projectAssetWatch` uses
`infrastructureDaysUntilDue` (which can be negative). The two disagree around a
year boundary. Separately, `observation.infrastructure.assets` rows omit
`overdueDays`, `enablingTool` and `repairCostCents` that the status tool exposes
(the heuristically heavier `assetWatch` row has them, capped at 48 rows).

**Fix:** use `infrastructureDaysUntilDue` in the status tool; add
`overdueDays`, `enablingTool`, `repairCostCents` to the `assets` projection.

- **Positive regression:** at year 1 day 5 after a year 0 day 300 inspection,
  both surfaces report the same negative `daysUntilDue` and the same
  `overdueDays`.
- **Negative regression:** an asset due later in the current year shows a
  positive countdown and `overdueDays === 0` on both surfaces.

---

## FENCE-09 — Pasture refusal does not name the failing asset (Medium)

**Where:** `src/farmbench/engine/housing.ts#validatePastureAssignment` (572–597);
`registry/housing.ts` 1034–1058; `registry/field-work.ts` 1715;
`registry/leases.ts` 1788.

**What happens:** the refusal returns `{ ok:false, code:'PASTURE_ASSET_FAILED',
enablingTool:'repair_infrastructure_asset' }` with no `failedAssetIds` or
`failedKinds`. `infrastructureFieldGate` (used for drainage blocks) does include
them; `failedInfrastructureKinds` discards the ids.

**Fix:** include `failedAssetIds` and `failedKinds` (mirroring
`infrastructureFieldGate`) in the refusal `data`, and surface the gate in
`get_infrastructure_status`/`assetWatch` for fence assets too.

- **Positive regression:** a failed fence on the field returns
  `PASTURE_ASSET_FAILED` with the fence's id, kind and `repair_infrastructure_asset`.
- **Negative regression:** a field with no failed assets returns `ok:true`.

---

## FENCE-10 — Storm targets all assets; flood can exceed 15% (Medium)

**Where:** `src/farmbench/engine/events.ts` 1178–1195;
`src/farmbench/engine/infrastructure-assets.ts#applyFloodAssetExposure`
(1945–1950, 3053–3069); `FLOOD_RUNOFF_EXTRA_DAMAGE_MAX_PCT`.

**What happens:** `exposedInfrastructureAssetIds` is the id of *every* asset, so
a `fire`/`hail`/`blizzard`/`derecho`/`winter_storm` damages every fence on the
farm regardless of location or field scope. Flood exposure's per-asset cap is
`MAX_FLOOD_EXPOSURE_DAMAGE_PCT + FLOOD_RUNOFF_EXTRA_DAMAGE_MAX_PCT = 25` for a
field with runoff stamps, not the published 15.

**Fix:** pass the event's affected field(s)/structure scope to
`applyStructureWeatherDamage` (or filter assets to the affected fields), and
either cap `exposurePctFor` at 15 or publish the 25% ceiling in the docs and
prompt constant.

- **Positive regression:** a storm on field A leaves a fence scoped to field B
  untouched; a flood on a dry field caps at 15%.
- **Negative regression:** an event on the fence's own field still damages it
  once per event id and never charges twice.

---

## FENCE-11 — Re-inspection of a failed asset can report `failed:false` (Low)

**Where:** `src/farmbench/engine/infrastructure-assets.ts#inspectInfrastructureAsset`
(1094–1141); `registry/infrastructure.ts` 303–315.

**What happens:** the returned `failed` boolean is only `draw < risk`. If the
asset is already `failed:true`, a subsequent inspection whose draw passes
returns `code:'OK', data:{ failed:false }` while the persisted asset stays
failed (the tool spreads itself with `failed` untouched).

**Fix:** return `failed: existing.failed === true || draw < risk` (and
`INSPECTION_DEFECT`) whenever the asset remains failed after the call.

- **Positive regression:** re-inspecting a failed fence returns
  `INSPECTION_DEFECT` and `failed:true`.
- **Negative regression:** a healthy asset that passes returns `OK, failed:false`.

---

## FENCE-12 — Localized drift (Low)

1. **Default id collision.** `register_infrastructure_asset` defaults `id` to
   `${kind}-${state.clock.day}`; a second registration of the same kind on the
   same day throws in `addInfrastructureAsset` and surfaces as
   `VALIDATION_ERROR`. Fix: append a sequence suffix from the existing assets.
2. **Dispose skips derates.** `dispose_infrastructure_asset` removes the asset
   without `applyInfrastructureServiceDerates`. Fix: re-run the derate writer
   after the filter.
3. **Construct keeps suppression stamp.** `applyInfrastructureConstruction`
   preserves `lastFailureNoticeYearIndex`/`lastDueNoticeYearIndex`; a repaired
   fence cannot re-notify in the same year. Fix: clear with `withoutNoticeStamps`
   as `repairInfrastructureAsset` does.
4. **Notice map gaps.** `INFRASTRUCTURE_FAILED_FENCE` and
   `INFRASTRUCTURE_INSPECTION_DUE` are absent from `NOTICE_TOOL_BY_CODE`
   (they still carry explicit `enablingTool`; the kind code defaults to `low`
   severity). `STRUCTURE_STORM_DAMAGE` maps only to `repair_structure`, though
   its message names both repair tools. Fix: register the codes and split the
   storm notice by target kind.
5. **Event write-down excludes assets.** `applyStructureWeatherDamage`
   `writeDownCents` sums only structure losses; infrastructure asset damage is
   not added. Fix: include the asset NAV delta in `writeDownCents`.
6. **Inspection RNG not year-scoped.** `uniform(seed,'machinery',day,...)` can
   repeat the same draw for the same day-of-year in consecutive years. Fix: use
   the same year-scoped coordinate as the Night roll.

Each fix needs a unit test in `tests/unit/`; the positive/negative patterns are
included in the per-finding sections above.

---

## Implementation status (2027-01-01)

Re-derived against the current tree and closed every finding below. Each is
**Implemented and verified** by a targeted regression test in
`tests/unit/fence-entity-readiness.test.ts` (23 tests, all passing) or by a
re-run committed test set. Nothing is blocked.

| ID | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| FENCE-01 | High | Implemented and verified (already in tree; confirmed) | `src/farmbench/engine/infrastructure-service.ts#infrastructureDueOrigin` (`lastInspectedYearIndex + 1`), `#infrastructureOverdueDays`, `#infrastructureDaysUntilDue` (no `-0`) | `FENCE-01` tests: on-time day-140 inspection → `overdueDays 0`, `daysUntilDue 364` on day 141, 0 on year-1 day 140 with no failure; never-inspected still reads 365 |
| FENCE-02 | High | Implemented and verified | `src/farmbench/engine/scenario.ts` (`perimeter_fence` structure `infrastructureAssetId`, opening `fence` asset in `OPENING_INFRASTRUCTURE`), `src/farmbench/engine/housing.ts#paddockFenceDown`, `src/farmbench/tools/registry/housing.ts#invokeFenceCheck` (names failed asset; repairs it) | `FENCE-02` tests: opening link present; storm-damaged opening fence ≤ 20 → failed, `theftExposureFactor > 1`, `fence_check` returns `FENCE_DOWN` with `failedAssetIds`, repair restores both |
| FENCE-03 | High | Implemented and verified | `src/farmbench/engine/farm-security.ts#THEFT_DETERRENCE_BY_ASSET` (0.3), `#theftDeterrenceFromAssets`, `theftDeterrenceBreakdown.fenceShare` | `FENCE-03` tests: healthy fence `fenceShare 0.7` / `factor 0.7`; no fence → 1; failed fence climbs to 0.82 and `theftExposureFactor > 1`; `expectedLossAvoidedCentsPerYear ≥ 15_000` (= one repair) |
| FENCE-04 | Medium | Implemented and verified (already in tree; confirmed) | `src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_MONTHLY_WEAR_PCT` (0.5) in `advanceInfrastructureNight` on the 30-day cadence | `FENCE-04` test: day-30 Night tick lowers condition below 100 |
| FENCE-05 | Medium | Implemented and verified (already in tree; confirmed) | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` calls `applyInfrastructureConstruction`; notice `INFRASTRUCTURE_CONSTRUCTED` | `FENCE-05` test: completion gains +10 once, emits the notice, replay is a no-op |
| FENCE-06 | Medium | Implemented and verified | `src/farmbench/tools/registry/infrastructure.ts#get_infrastructure_status` adds `constructAvailable` and `constructEnablingTool` (`start_work_order` / `buy_machine`) | `FENCE-06` test: opening fleet reports `constructAvailable:false`, `constructEnablingTool:'buy_machine'` |
| FENCE-07 | Medium | Implemented and verified (already in tree; confirmed) | `src/farmbench/engine/agronomy.ts` reads `field.infrastructureServiceFactor`; `applyInfrastructureServiceDerates` persists it | `FENCE-07` test: a failed field fence lowers the persisted field factor below 1 |
| FENCE-08 | Medium | Implemented and verified (already in tree; confirmed) | `src/farmbench/tools/registry/infrastructure.ts#get_infrastructure_status` uses `infrastructureDaysUntilDue`; `src/farmbench/engine/observe-views.ts` asset rows carry `overdueDays`, `enablingTool`, `repairCostCents` | `FENCE-08` test: status and observation agree on `daysUntilDue`/`overdueDays` and expose the enabling fields |
| FENCE-09 | Medium | Implemented and verified | `src/farmbench/engine/housing.ts#validatePastureAssignment` returns `failedAssetIds`/`failedKinds`; propagated in `registry/housing.ts`, `registry/field-work.ts`, `registry/leases.ts` | `FENCE-09` tests: failed fence returns `PASTURE_ASSET_FAILED` with id/kind/`repair_infrastructure_asset`; clean field passes |
| FENCE-10 | Medium | Implemented and verified | `src/farmbench/engine/infrastructure-assets.ts#applyFloodAssetExposure` caps `exposurePctFor` at `MAX_FLOOD_EXPOSURE_DAMAGE_PCT` (15); `#applyStructureWeatherDamage` honours `fieldId` even when `assetIds` is supplied | `FENCE-10` tests: field flood with runoff stamps loses exactly 15; field A storm leaves field B fence at 100 |
| FENCE-11 | Low | Implemented and verified (already in tree; confirmed) | `src/farmbench/engine/infrastructure-assets.ts#inspectInfrastructureAsset` returns `failed: asset.failed === true` | `FENCE-11` test: re-inspection of a failed fence reports `failed:true` |
| FENCE-12 | Low | Implemented and verified | (1) default id sequence in `registry/infrastructure.ts#register_infrastructure_asset`; (2) dispose derates (in tree); (3) construct clears notice stamps (in tree); (4) `observe-alerts.ts#NOTICE_TOOL_BY_CODE` adds `INFRASTRUCTURE_FAILED_*`, `INFRASTRUCTURE_INSPECTION_DUE`, `INFRASTRUCTURE_STORM_DAMAGE`; storm notice split in `applyStructureWeatherDamage`; (5) `events.ts` books `assetWriteDownCents` via `addEventDamage`; (6) year-scoped inspection RNG (in tree) | `FENCE-12` tests: same-day default ids distinct; dispose restores field factor; construct clears `lastFailureNoticeYearIndex`; notice map resolves fence/inspection/storm codes; asset-only storm books NAV write-down and emits `INFRASTRUCTURE_STORM_DAMAGE`; inspection stamps the year |

### Intentional behavior changes

- The opening `perimeter_fence` structure and an opening healthy `fence`
  infrastructure asset are one book. The asset is linked by
  `structure.infrastructureAssetId`, so NAV is unchanged (linked assets are
  excluded from the unlinked-asset NAV sum), but the opening state now contains
  one extra infrastructure asset row (`perimeter_fence`).
- A healthy perimeter fence earns a 0.3 theft deterrence share
  (`theftDeterrenceFromAssets`), so an untouched opening farm's
  `theftDeterrenceFactor` is 0.7 rather than 1.0. Stale expectations in
  `tests/unit/engine/farm-security.test.ts`,
  `tests/unit/entity-readiness/automation-security-camera.test.ts` and
  `tests/unit/backlog-r17-agent1.test.ts` were updated. A failed fence still
  adds the exposure uplift.
- `fence_check` now reports `FENCE_DOWN` (with `failedAssetIds` and
  `repair_infrastructure_asset`) when a farm-wide fence/gate asset is failed;
  `repair:true` repairs both the paddock flag and the failed asset, charging the
  asset's repair cost as well.
- Flood exposure is capped at the published 15% (runoff can lift a lower
  severity to the ceiling, never past it).
- Asset-only storm damage emits `INFRASTRUCTURE_STORM_DAMAGE` (enabling tool
  `repair_infrastructure_asset`) and its NAV write-down is booked on the event.

### Artifacts affected

`buildStartingState` now includes an extra `perimeter_fence` infrastructure
asset and the theft deterrence baseline is 0.7. Golden/reference state hashes,
observation snapshots and any fixture that enumerates opening infrastructure
assets are stale and must be regenerated by the owning pipeline (not
regenerated here per the task constraints). No committed reference artifact was
recomputed in this pass.
