# Findings and fixes — Mulcher

No runtime probe was performed; all findings are source-derived.

## MULCHER-M-01 (Medium) — Mulcher calibration consequence is unwired

- **Location:** `mulcherCalibrationLossPct` `src/farmbench/engine/calibration.ts:163`; `applyCalibrationConsequences` `src/farmbench/engine/machinery-system.ts:1166` (no mulcher branch).
- **What the prompt claims:** a genuine configured-tolerance breach moves real state and a bad setting is disclosed up front.
- **What the source does:** `mulcher` is a registered calibration kind (`calibration.ts:59`, 365 d at `:98`), but nothing calls `mulcherCalibrationLossPct`; no notice or residue loss follows an overdue mulcher.
- **Why it matters:** the agent can pay for a calibration routine that has no effect, and a bad setting is silent.
- **Fix:** in the mulch completion (`crop-operations.ts:1947`) or `applyCalibrationConsequences`, read the bound mulcher's `calibrationDays['mulcher']`, scale `incorporation` by `(1 − mulcherCalibrationLossPct(overdue)/100)`, and emit a `MULCHER_UNCALIBRATED` notice with the enabling tool.
- **Positive regression:** overdue mulcher → lower residue incorporation + one notice; calibrated → full incorporation.
- **Negative regression:** a fresh mulcher is not penalised; a different implement's calibration cannot affect mulch.
- Re-verified: `mulcherCalibrationLossPct` (`calibration.ts:163`) has no caller anywhere in `src/farmbench`; `applyCalibrationConsequences` (`machinery-system.ts:1166-1412`) branches for sprayer/planter/irrigation/till/mower/baler/tyres only (source-verified).
- Improved fix: the proposed consumer is correct but incomplete. `deliveredCalibrationDays` (`src/farmbench/tools/registry/machinery.ts:332-347`) maps only `plant`/`spray`/`harvest`, so a newly bought mulcher carries no `mulcher` stamp and would be overdue from day 0 the moment M-01 is wired (the planter NEW-CAL-DEBT shape). Stamp `mulcher` at purchase alongside `planter`/`sprayer`/`combine`, or treat a machine acquired this season as current.

## MULCHER-02 (Low) — Calibration kind mapping differs from the prompt

- **Location:** `calibrationKindsForMachine` `src/farmbench/tools/registry/machinery-logistics.ts:67` (`mulcher: ['mulcher']` at `:103`).
- **What the prompt claims:** the mulcher inherits only the generic tyre calibration debt.
- **What the source does:** it gets `mulcher` and no tyre interval.
- **Fix:** update the prompt/lat docs, or add `'tyres'` to the mulcher mapping if that is intended.
- Re-verified: `machinery-logistics.ts:103` (`mulcher: ['mulcher']`), interval 365 d at `calibration.ts:98` (source-verified). The mapping is not the only tyre authority: the unconditional tyre-notice branch and its consequences are covered as a new finding in `planter-8row` NEW-02 (a machine whose mapping omits `tyres` still gets a `TYRES_UNCALIBRATED` notice it cannot clear).

## MULCHER-03 (Low) — Cold-season wear multiplier is 4, not 2

- **Location:** `COLD_WEAR_MULTIPLIER` `src/farmbench/engine/machinery.ts:181`; applied at `machinery-system.ts:450` (originally cited as `:448`).
- **Fix:** correct the prompt/docs (the constant is the authority) or change the constant if 2 was intended.
- Re-verified: `COLD_WEAR_MULTIPLIER = 4` (`machinery.ts:181`) and the Night wear pass uses `(freezing ? COLD_WEAR_MULTIPLIER : 0.5)` (`machinery-system.ts:450`) (source-verified).

## MULCHER-04 (Low) — Operation tools are not in `machineryToolEntries`

- **Location:** `machineryToolEntries` `src/farmbench/tools/registry/machinery.ts:628`; actual tools `start_work_order` `registry/scheduler.ts:341`, `terminate_crop` `registry/field-work.ts:558`.
- **Fix:** update the prompt's cited surface.
- Re-verified: all three locations still match (source-verified). Both operations are registered through the scheduler/field-work tools, not as implement-specific entries.

## MULCHER-05 (Medium -> Low) — `resaleValueAtCondition` ignores engine hours

- **Location:** `src/farmbench/engine/machinery.ts:488`.
- **What the prompt claims:** resale prices from persisted condition and hours.
- **What the source does:** condition only; `realisticResaleValueCents` (`:565`) and auction (`:1822`) include hours.
- **Fix:** price private sale via `realisticResaleValueCents(machine, condition)`.
- **Positive regression:** high-hours mulcher quotes below a low-hours one at equal condition.
- **Negative regression:** leased machine (resale 0) still quotes 0.
- **Correction (Medium -> Low):** the helper claim is true, but the impact claim is not. Private sale already settles on `machineSaleQuoteCents` (`src/farmbench/tools/registry/machinery.ts:1495`) -> `realisticResaleValueCents` (`machinery.ts:1773-1778`), which applies hours and age. The hours-blind `resaleValueAtCondition` now feeds only display fields: `conditionAtResaleCents` in `get_machinery_status` (`registry/machinery.ts:807`) and `conditionAppliedCents` in the `sell_machine` result (`:1567`). Fix status: **Already implemented** for the sale path; the residual is a misleading display field, hence Low.

## New findings (enhancement pass)

### NEW-01 (High) - `terminate_cover` is refused for the mulcher by its empty `crop_scope`

- **Evidence class:** source-verified
- **Location:** crop-scope gate `src/farmbench/engine/scheduler/machine-capability.ts:519-556` (`headerCoversCrop` at `machinery.ts:967-972`); catalog `src/farmbench/catalog/data/equipment.json` (mulcher `crop_scope: []`); terminate creation `src/farmbench/tools/registry-work-orders.ts:2456-2475`; refusal handling `:2562-2595`.
- **What the prompt claims:** the mulcher's two operations are `mulch` and `terminate_cover`, and cover termination is its economic loop.
- **What the source does:** `terminate_cover` is one of the crop-scoped operations (line 522). `scopeEntry` is the mulcher (the only bound implement that carries `terminate_cover`), and `headerCoversCrop([], cropId)` is `[].includes(cropId)` = false, so every termination on a field with a `cropStand` returns `CROP_SCOPE_MISMATCH`; `registry-work-orders.ts:2562-2595` then drops the proposal. The planter branch explicitly treats an empty scope as unrestricted (`machine-capability.ts:811-814`), the terminate branch does not.
- **Why it matters:** the advertised `terminate_cover` capability is dead for this machine on the normal whole-field path (`createTerminateWorkOrder` requires `field.cropStand`, `registry-work-orders.ts:2456`), so the mulcher can never bank cover N or residue through the tool surface.
- **Exact fix:** treat an empty `crop_scope` as unrestricted in the mow/rake/terminate branch (mirror the planter guard `(scope.length ?? 0) > 0`), or publish `cover_mix`/`alfalfa` in the mulcher's catalog `crop_scope`.
- **Positive regression:** `terminate_crop` on a `cover_mix` field with a 75 hp tractor + mulcher bound activates (or queues) instead of returning `CROP_SCOPE_MISMATCH`, and completion banks N/residue.
- **Negative regression:** a header with a non-empty, non-matching scope still gets `CROP_SCOPE_MISMATCH`; the forage cutter scoped to `cover_mix` still passes.

### NEW-02 (Medium) - Zoned mulch bypasses condition penalties, compaction and the poor-condition notice

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/scheduler/zone-commit.ts:129-136` vs `src/farmbench/engine/crop-operations.ts:1947-2008`; whole-field completion skipped for zoned C-owned ops at `src/farmbench/engine/scheduler/index.ts:2393-2399`.
- **What the prompt claims:** saturated/frozen/stony ground smears or scalps residue, adds compaction and is disclosed.
- **What the source does:** a zoned mulch commit applies only `residueKgHa * zoneFactor(0.6, fraction)` and the mulch stamps. The saturation/frozen/stone penalties, the compaction delta and `MULCH_POOR_CONDITION` live only in `applyFieldOperationCompletion`, which the scheduler skips when `order.zones !== undefined` for a zone-committable op. A zoned pass on saturated ground therefore removes more residue than the legacy pass (0.6 vs 0.6 x 0.8) and adds no compaction or notice.
- **Why it matters:** the worst-ground consequences the audit credits are unreachable exactly when the field is zoned, and the zone path rewards bad conditions.
- **Exact fix:** extract the condition-aware mulch settlement into a shared helper and call it from both `applyFieldOperationCompletion` and `applyProportionalFieldEffect` (proportional residue, compaction and one notice), or let zoned mulch settle once through the legacy completion at 100%.
- **Positive regression:** zoned mulch on saturated, frozen, stony ground removes the same total residue as whole-field mulch and adds the same compaction plus one `MULCH_POOR_CONDITION` notice.
- **Negative regression:** dry zoned mulch still returns exactly 0.6 residue, adds no compaction, and re-committing a zone stays an idempotent no-op.

## Enhancement pass summary

| ID | Original severity | Disposition | Enhanced severity |
|---|---|---|---|
| MULCHER-M-01 | Medium | Confirmed (fix improved) | Medium |
| MULCHER-02 | Low | Confirmed (line corrected to `:103`) | Low |
| MULCHER-03 | Low | Confirmed (line corrected to `:450`) | Low |
| MULCHER-04 | Low | Confirmed | Low |
| MULCHER-05 | Medium | Corrected (scope/severity; sale path already hours-aware) | Low |
| NEW-01 | - | New (terminate_cover crop-scope block) | High |
| NEW-02 | - | New (zoned mulch bypass) | Medium |

Counts: confirmed 4, corrected 1, invalidated 0, superseded 0, needs-runtime 0, new 2.
No runtime probe was performed; every disposition above is source-verified.
