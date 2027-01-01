# Findings and fixes

Severity-ranked findings for `prompts/extra-prompts/operations/06-zone-commit-farmer.md`.
Audit date: 2026-12-29. Evidence classes: `source-verified`,
`runtime-probed` (seed-1 probes in `probes/`), `test-verified`,
`docs-verified`, `reference-artifact`.

## F1 (Medium) — Observation hides two of the multiplier inputs and any composed field multiplier

**Evidence:** `probes/probe-zone-commit-live.seed1.ts` orientation block:

```
observationExposes.weedRiskSeedbank: 0.15
observationExposes.ph: 6.5
observationExposes.stoneLoad: 2
observationExposes.residueKgHaPresent: false
observationExposes.phosphorusStratificationPresent: false
observationExposes.fieldMultiplierPresent: false
```

**Live-caller chain:** `get_observation` → `buildObservation`
(`src/farmbench/engine/observe.ts`) projects the field slice; it includes
`weedRisk.seedbank`, `ph`, `lime`, `stoneLoad` and `zones`, but omits
`residueKgHa` and `phosphorusStratification` (the former exists only as a type
at `observe.ts` ~1567). `get_field_status`
(`src/farmbench/tools/registry/observability.ts`) publishes
`soil.phosphorusKgHa` but not the stratification index, and no tool publishes
residue. Those scalars are exactly what `applyZoneCompletion` changes
(`zone-commit.ts#applyProportionalFieldEffect`) and what
`yield.ts#soilMemoryYieldFactor` consumes. The agent can watch a zone commit
move `weedRisk.seedbank` (live probe) but cannot see the residue or P-strat
half of the "whole-field multiplier".

**Fix:**

1. In the field projection of `src/farmbench/engine/observe.ts` (near the
   `soil*` fields), add read-only
   `residueKgHa: Math.round((field.residueKgHa ?? 0) * 100) / 100` and
   `phosphorusStratification: field.phosphorusStratification ?? 0.2`.
2. Add an optional derived `soilMemoryMultiplier` computed from
   `src/farmbench/engine/yield.ts#soilMemoryYieldFactor` over the persisted
   weed/strato inputs when the run seed is known (read-only, never settled).
3. Mirror the two raw scalars in `get_field_status`'s field row
   (`src/farmbench/tools/registry/observability.ts`, around the `soil:` block)
   so a field-scoped read can see them too.
4. Add a test asserting the keys are present and reflect
   `applyZoneCompletion` output.

## F2 (Low) — `committedZones` is declared but never populated in the observation, and no public tool can commit/retry a zone

**Evidence:**

- `probes/probe-zone-commit-live.seed1.ts`: raw `get_work_orders` carries
  `committedZones: ["Z-01"]` after commit; a follow-up inspection of
  `get_observation` work orders shows `zoneProgress` + `doneAcres` but
  `has committedZones: false`.
- Engine retry has no tool entry point: `applyZoneCompletion` is called only by
  `src/farmbench/engine/scheduler/index.ts#runScheduler` (~1162).

**Source:** `src/farmbench/engine/realism/zone-observation.ts#zoneWorkOrderSlice`
returns `zoneId`, `zoneProgress`, `doneAcres` only, while
`src/farmbench/engine/observe.ts` declares `committedZones` on
`WorkOrderObservation` (~2880).

**Impact:** an agent reading `get_observation` cannot tell whether a completed
zone was actually committed, and cannot explicitly retry a completion to test
idempotency (it must infer from `zoneProgress` and time ticks). Low severity
because `zoneProgress` and `get_work_orders` exist.

**Fix:**

1. Extend `zoneWorkOrderSlice` in
   `src/farmbench/engine/realism/zone-observation.ts` to include
   `committedZones: order.committedZones` when defined.
2. Update `lat.md/scheduler.md#Coverage encoding and zone commits` to state
   explicitly that commit is scheduler-internal, not an agent tool (or add a
   read-only `get_zone_commits`/decision field if an explicit retry is desired).
3. Add a test that `buildObservation().workOrders[].committedZones` reflects
   the committed bit after a zone completes.

## F3 (Low) — `runScheduler` commits a completed zone twice in code

**Evidence:** `src/farmbench/engine/scheduler/index.ts` (~1162–1170):

```ts
const result = applyZoneCompletion(base, committed, zoneId, completedClock);
zoneFieldState = result.state;
committed = commitZone(committed, zoneId);
```

`applyZoneCompletion` already returns `order: commitZone(order, zoneId)`
(`zone-commit.ts`), so the commit bit is stamped again even though the bit is
already present. `commitZone` is idempotent (`work-orders.ts#commitZone`
returns the same reference when already committed), so there is **no**
double-apply and no double entry in `committedZones`; the probe confirms
`committedZones ["Z-01","Z-02"]` and one field effect per zone.

**Fix:** use the returned order instead of re-stamping:

```ts
const result = applyZoneCompletion(base, committed, zoneId, completedClock);
zoneFieldState = result.state;
committed = result.order;
```

and gate `applyZoneDECommit` on `result.committed` (defensive idempotency for
D/E ops that are not individually idempotent). This also removes the unused
`result.order` path.

## F4 (Informational) — C-owned zone commits do not change per-zone spatial health; the seam is field scalars plus a memo bump

**Evidence:** `applyZoneCompletion` writes only field-level scalars; it never
touches `field.zones`, `zoneSoils`, `sprayDamage`, or grid cells. The only
spatial hook is `notifyZoneCommits` (`spatial/parallel/rollup-cache.ts`),
which marks memo caches dirty and changes no state. Grid truth advances via
`spatial/grid-tick.ts#applyGridTickToState`; per-zone raster deltas are queued
only by the D/E path (`crop-zone-commit.ts#writeZonePlots` →
`queueZoneRasterDeltas` → `queueZoneCommitDelta`).

**Impact:** behaviour matches the documented sentence "zone commits bump the
memo cache while `applyGridTickToState` advances the grid", but the section
heading ("Zone commits and spatial health") overstates a direct spatial-health
effect. No bug was found in the C-owned path.

**Fix (documentation or seam choice):**

- Either clarify `lat.md/engine-support.md#Zone commits and spatial health`
  that C-owned commits change field-level chemistry and cache versions only, or
- if a zoned till is meant to reduce per-zone residue/spray exposure in the
  grid immediately, extend `applyProportionalFieldEffect` to queue a
  field/zone deltas via `queueZoneCommitDelta` for the next grid tick (once per
  committed zone).

## Checked and not defects

- **Partial coverage refusal:** `applyZoneCompletion` throws
  `TypeError: cannot commit incomplete zone Z-02` (engine probe).
- **Idempotent retry:** replay returns `committed: false`, `event: null`, and
  identical `state`/`order` references (engine and live probes).
- **Exact composition:** 2×20-acre `till` yields `weedSeedbank 0.135`,
  `phosphorusStratification 0.14`; lime pH `6.5 → 6.56`; `stone_pick` drops a
  class only on the final zone (engine probe).
- **Stuck `queued` after a mid-order breakdown:** traced to the chisel plow
  remaining laid up (winter lay-up) while the tractor was repaired; the
  scheduler then had `schedulableMachines: 0`. Un-laying both tractor and
  implement resolves it (live probe completes both zones). Not a zone-commit
  defect, though `activate_work_order` returning `alreadyScheduled: true` on a
  queued order is the same wiring gap recorded in the capacity-binding report.

## Implementation status (2026-12-31)

All four findings are fixed and verified against the current tree.

| Finding | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| F1 — observation hid residue, P stratification and composed multiplier | Medium | Implemented and verified | `src/farmbench/engine/observe.ts` (`FieldObservation.phosphorusStratification`, `FieldObservation.soilMemoryMultiplier`); `src/farmbench/engine/observe-views.ts` (`projectFieldBlocks` field projection); `src/farmbench/tools/registry/observability.ts` (`get_field_status` field row) | New tests in `tests/unit/engine/work-orders-zones.test.ts` ("zone commit observation readout"); probe `probes/probe-zone-commit-observe.seed1.ts` (residueKgHa `707.11`, phosphorusStratification `0.16733…`, soilMemoryMultiplier `0.9254`); re-run of `probe-zone-commit-live.seed1.ts` shows `residueKgHaPresent: true` and `phosphorusStratificationPresent: true` |
| F2 — `committedZones` unpopulated in observation; commit call undocumented as scheduler-internal | Low | Implemented and verified | `src/farmbench/engine/realism/zone-observation.ts` (`ZoneWorkOrderSlice.committedZones`, `zoneWorkOrderSlice`); `lat.md/scheduler.md#Coverage encoding and zone commits` | Test `observation work orders expose committedZones after a zone commit`; probe `probe-zone-commit-observe.seed1.ts` shows `workOrder.committedZones: ["Z-01"]` |
| F3 — `runScheduler` re-stamped the commit bit | Low | Implemented and verified | `src/farmbench/engine/scheduler/index.ts` (`runScheduler`: uses `result.order`, gates D/E commit and coverage count on `result.committed`; removed unused `commitZone` import) | Test `applyZoneCompletion returns the committed order without a second stamp`; scheduler integration test in `tests/unit/engine/work-orders-zones.test.ts` (2 `ZONE_COMPLETE`, no double apply) |
| F4 — spatial-health heading overclaimed C-owned effect | Informational | Implemented and verified | `lat.md/engine-support.md#Zone commits and spatial health` | Clarifies C-owned commits mutate field scalars + memo cache only, D/E commits queue via `queueZoneCommitDelta`; `lat check` shows no new broken links from these edits |

### Verification commands run

- `bun test tests/unit/engine/work-orders-zones.test.ts` — 27 pass, 0 fail.
- `bun test tests/unit/w3-read-tools.test.ts -t "get_field_status"` — 1 pass.
- `bun test tests/unit/engine/enh-slice-19b.test.ts` — 9 pass, 1 fail: the pre-existing `mask fallback reasons > an unsupported cellM` test fails in `assertCoverageInvariants` (`work-orders.ts:1746`), unrelated to this report's findings and untouched by these edits. (Recorded, not muted.)
- `bun prompt_results/agent-extra-readiness/operations/zone-commit-farmer/probes/probe-zone-commit-engine.seed1.ts` — composition/idempotency/partial-refusal/ph-lime/stone all unchanged and correct.
- `bun prompt_results/agent-extra-readiness/operations/zone-commit-farmer/probes/probe-zone-commit-live.seed1.ts` — live two-zone commit succeeds; observation now exposes residue/P stratification (`residueKgHaPresent: true`, `phosphorusStratificationPresent: true`).
- `bun prompt_results/agent-extra-readiness/operations/zone-commit-farmer/probes/probe-zone-commit-observe.seed1.ts` — field readout and work-order `committedZones` confirmed.
- `bunx biome check` on all touched source/test files — no errors in the changed lines (only pre-existing repo warnings remain).
- `lat check` — no new errors from the edited lat.md links (repo already reports 301 pre-existing errors elsewhere).

### Intentional behavior changes

- `get_observation` field projection now always emits `residueKgHa` (2 dp, default `0`), `phosphorusStratification` (default `0.2`) and a read-only `soilMemoryMultiplier` derived from `soilMemoryYieldFactor`.
- `get_field_status` field rows now include the same two raw scalars.
- Observation work-order rows now include `committedZones` once zoning has committed a zone.
- `runScheduler` now uses `applyZoneCompletion`'s returned order and skips D/E commit/coverage counting on a defensive replay; no observable double-apply existed before, so behavior is unchanged for normal runs.
