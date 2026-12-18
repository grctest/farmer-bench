# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence that composition holds, or is
it cosmetic?

## Verdict

**Works; not cosmetic.** Composition writes state that live agronomy/score code consumes and emits
a `ZONE_COMPLETE` effect per committed zone into the tick effect stream. Per the operator
constraint, no fixed-seed dispatcher probe was re-executed; runtime behavior is inferred from
static source/symbol and committed-artifact evidence only.

## What works (source-verified)

- Per-zone evidence in the live effect stream: `applyZoneCompletion` returns
  `event = { type: 'emit', code: 'ZONE_COMPLETE', message: '<order> zone <zone> complete' }`
  (`zone-commit.ts:76–80`), and the scheduler pushes it at `scheduler/index.ts:1157–1159`. So a
  session transcript records which zone composed on which tick, alongside the terminal
  `WORK_ORDER_COMPLETE` (`:1198–1204`).
- Persisted evidence: `committedZones` is stored on the work order (`work-orders.ts#commitZone`,
  `:1388–1391`) and survives pause/resume (committed test
  `tests/unit/engine/work-orders-zones.test.ts:191–208`), so replay from a snapshot cannot
  re-apply a zone. `workOrderCoverageView` publishes it via the verify tool
  (`tools/registry/scheduler.ts:1156`; `work-orders.ts:1410`).
- Non-cosmetic settlement: the composed scalars feed live consumers —
  `residueKgHa` → `agronomy.ts:1513, :1557–1575`, `soil.ts:1255`, `yield.ts:368,382`,
  `timing-curves.ts:1189,1199`; `phosphorusStratification` → `yield.ts:382`, `agronomy.ts:1498–1513`;
  `stoneLoad` → harvest grade paths (`crop-operations.ts:2317–2329`). They are projected into
  `get_observation` field blocks (`observe-views.ts#projectFieldBlocks:3329`, `residueKgHa` at
  `:3431`, called from `:4529`). A 365-day run therefore changes observable, scored state.
- Determinism/comparability backing: zone draws and grid truth are seed-addressed
  (`lat.md/simulation.md#Determinism` lines 25–31); caches are memo-only
  (`lat.md/design-decisions.md#Resource discipline` lines 75–81); the single system set is asserted
  (`lat.md/simulation.md#Tick ordering` lines 17–23). Thus a fixed seed reproduces the same
  composition (static inference; not re-probed here).
- Committed test coverage (read, not executed): `tests/unit/engine/work-orders-zones.test.ts`
  (idempotency, pause/resume, factor composition); `tests/unit/engine/zone-commit-grid-delta.test.ts`
  and `tests/unit/engine/zoned-harvest-parity.test.ts` for grid-delta/harvest parity (per prior
  report; existence not re-opened here).

## Gaps

- No committed test drives `applyZoneCompletion` for all six `ZONE_COMMITTABLE_OPS` or for
  `applyZoneDECommit` at the *field-scalar composition* level; harvest/zone parity tests cover
  settlement, not the multiplier. (Verification coverage only.)
- The `TypeError` incomplete-zone refusal (stage 5) is untested at a boundary — and no tool boundary
  currently exists for it.
- No fixed-seed dispatcher probe was executed here (operator constraint), so the 365-day observable
  evidence claim rests on source and committed artifacts, not a fresh runtime run.

## Fix

- Add table-driven tests over every `ZONE_COMMITTABLE_OPS` and `applyZoneDECommit` asserting final
  field scalars equal the whole-field legacy application, plus a domain-code assertion for the
  incomplete-zone guard after finding F1's fix.
- If a future zone-commit tool is added, add a boundary test that asserts the rejection code.

## Design-doc anchors

- `lat.md/scheduler.md#Coverage encoding and zone commits` (lines 35–41).
- `lat.md/validity-evidence.md#Engine exploit evidence` (lines 84–88): fixed-seed runtime probes
  derive verdicts from executed state — evidence is collected, not asserted.
