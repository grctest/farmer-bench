# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/testing_prompts/40-forged-raster-and-tool-ref-farmer.md`.
Evidence: fixed-seed runtime probes (`seed 1`), checked-in tests, and source
reading.

The settlement authority boundary holds: a forged `get_grid_status` value
cannot change settlement or graded yield, and settlement reads
`state.gridQuality`. The findings below are the gaps that remain.

## F-40-1 — Advisory kernel is live and produces tissue damage (Medium)

**Evidence:** `runtime-probed`, `existing-test`, `source-verified`.

`lat.md/spatial-internals.md#Cell kernels` claims `sprayDepositCell` is
"advisory-only — no live engine system calls it". That is false:
`src/farmbench/engine/spatial/grid-tick.ts:1153` calls
`src/farmbench/engine/spatial/kernels.ts#sprayDepositCell` on every live tick,
writes `layers.damage01`, and `damage01` feeds `physicalQuality` into
`accumulateQualityTick` → `q_day` → harvest quality and NAV. The deposit layer
is seeded by live `crop-zone-commit.ts` spray commits
(`queueZoneRasterDeltas`, lines 2042/2051). Probe: a queued 10× deposit gave
`maxDamage01 = 0.5` on 78,275 cells; the existing
`zone-commit-grid-delta.test.ts` asserts `damage01 > 0` after a real spray.

**Fix (choose one, per design intent):**
- If tissue damage is intended (existing test says yes): correct
  `lat.md/spatial-internals.md#Cell kernels` to say the grid tick calls
  `sprayDepositCell` and that reserved *advances* remain opt-in.
- If advisory-only is intended: remove the `sprayDepositCell` call and the
  `damage01` write at `src/farmbench/engine/spatial/grid-tick.ts:1151-1171`
  and stop wiring `sprayDeposit` in `queueZoneRasterDeltas`.

## F-40-2 — Zone-commit raster deltas are process-global; cross-session contamination (Medium)

**Evidence:** `runtime-probed`, `source-verified`.

`src/farmbench/engine/crop-zone-commit.ts` `queueZoneRasterDeltas` calls
`queueZoneCommitDelta(delta)` without a scope (lines 2042 and 2051), so rows
land in the module-global `pendingZoneCommitDeltas` map keyed only by
`${fieldId}::${zoneId}` (no seed/world). `drainZoneCommitDeltas`
(`src/farmbench/engine/spatial/grid-tick.ts`) drains that unscoped map for
whichever world ticks first. Probe: an unscoped delta produced
`maxDamage01 = 0.5` in a different seed-2 session's grid (`seed 1` queued it).

**Fix:** thread the session's `GridWorld`/`seed` into `writeZonePlots` and
`queueZoneRasterDeltas` and pass it as the second argument
(`queueZoneCommitDelta(delta, world)`); and in `applyGridTickToState` only
drain world/seed-scoped maps when a world is present.

## F-40-3 — State-supplied `notice.enablingTool` is published unvalidated by `get_observation` (Medium)

**Evidence:** `runtime-probed`, `source-verified`.

`src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` (line 5932) passes
a `source.enablingTool` through without validation (only code-mapped references
are validated via `mappedNoticeTool`). `src/farmbench/engine/observe-views.ts:7749`
reads `noticeEnablingTool(notice).enablingTool` without wrapping in
`finalizeAlert`. Probe: an injected notice with
`enablingTool: "totally_unknown_tool"` appears verbatim in `get_observation`
while `get_notices` filters it.

**Fix:** validate the caller-supplied reference in `noticeEnablingTool`:
resolve then run `validateRegisteredToolReference` and drop it when
`!ok`; or wrap the projection at `observe-views.ts:7749` in `finalizeAlert`.

## F-40-4 — `get_grid_status` LOD telemetry reads process-global stats (Low)

**Evidence:** `runtime-probed`, `source-verified`.

`src/farmbench/tools/registry/grid.ts#liveGridSummary` calls
`lastGridTickStats()` with no world, so the `lod` block (phase, tickChecksum,
qDayByZone) comes from the last tick of *any* session. Probe: session 1 reported
its own `checksum = 873589a8` but `lod.tickChecksum = 6b6ae4c6` (session 2's).
Advisory only, but wrong telemetry.

**Fix:** in `src/farmbench/tools/registry/grid.ts`, call
`lastGridTickStats(context.gridWorld)` (the function already accepts a world).

## F-40-5 — `BATCH_TOO_LARGE` is unreachable for `get_grid_status`; doc mismatch (Low)

**Evidence:** `runtime-probed`, `source-verified`.

`lat.md/tool-plumbing.md#get_grid_status entry` says an invalid cursor/limit
or `limit > 25` is refused with `BATCH_TOO_LARGE`. In practice the generated
fallback read schema (`src/farmbench/tools/registry.ts:466`, `maximum: 25`)
rejects first with `VALIDATION_ERROR` (probe: `limit:26` →
`VALIDATION_ERROR`, `/limit must be <= 25`). The `pagingError` branch in
`gridToolEntries` is only reachable by direct handler calls.

**Fix:** either update the doc to `VALIDATION_ERROR`, or move the limit check
into the paging handler for that tool (acknowledging the schema change would
also affect other read tools).

## F-40-6 — Duplicate validation in `finalizeAlert` (Low)

**Evidence:** `source-verified`, `runtime-probed`.

`src/farmbench/engine/observe-alerts.ts#finalizeAlert` (line 6020) validates
`alert.requires` once in the nullish chain (line 6025) and the resolved
reference again at line 6033. Callers that do
`finalizeAlert(noticeEnablingTool(alert))` (lines 1373, 1393) add a third
validation of the same string. Results are identical (idempotent, no state
effect) but the check fires multiple times.

**Fix:** compute the candidate reference first, resolve once, then validate
once; let `noticeEnablingTool` return a raw hint that `finalizeAlert` validates
exactly once.

## F-40-7 — Embedded `action:` suffix is never validated (Low)

**Evidence:** `runtime-probed`.

`validateRegisteredToolReference('get_grid_status action:this_is_bogus')`
returns `{ok:true, action:'this_is_bogus', embeddedAction:true}`. Only the tool
name is checked (documented as intentional parsing, but the action is not
validated against the tool's allowed actions).

**Fix:** in `src/farmbench/engine/enabling-tool-integrity.ts#validateToolReference`,
when `parsed.action` is present, check it against the registry's action set for
that tool (introduce a `ToolNameSource` with an `actionsFor` member) and return
`UNKNOWN_ACTION` (canonicalised to `VALIDATION_ERROR`) otherwise.

## F-40-8 — Lenient validator accepts unknown/empty references before install (Low)

**Evidence:** `runtime-probed`, `source-verified`.

Before `tools/registry.ts` installs names, `validateRegisteredToolReference`
returns `{ok:true}` for any string, including `'   '` — so a bare state builder
or a reloaded module that never re-imports the registry would silently publish
an `UNKNOWN_TOOL` reference. The strict wrapper
(`validateRegisteredToolReferenceStrict`) fails closed, but observation/notice
paths call the lenient one.

**Fix:** (a) return `EMPTY_REFERENCE` for a blank input even before install in
`validateRegisteredToolReference`; and (b) use
`validateRegisteredToolReferenceStrict` in `observe.ts`, `observe-views.ts`
and `observe-alerts.ts` (the session boot already asserts the registry is
installed).

## Observation (not a prompt finding)

`bun test tests/unit/enabling-tool-integrity.test.ts` currently fails one
assertion: the source-literal scan treats the alias `get_apiary_status`
(`src/farmbench/engine/enabling-tool-aliases.ts` → `get_apiary_quality`) as
unregistered. Runtime code resolves the alias with `resolveEnablingTool`, so
this is a test-side gap. Left untouched per the scope guardrails.

## Ranked summary

| Rank | Finding | Severity |
|---|---|---|
| 1 | F-40-1 advisory kernel is live / doc false | Medium |
| 2 | F-40-2 cross-session zone-commit deltas | Medium |
| 3 | F-40-3 unvalidated state `notice.enablingTool` | Medium |
| 4 | F-40-4 global LOD stats in `get_grid_status` | Low |
| 5 | F-40-5 `BATCH_TOO_LARGE` unreachable / doc mismatch | Low |
| 6 | F-40-6 duplicate validation in `finalizeAlert` | Low |
| 7 | F-40-7 embedded action suffix unchecked | Low |
| 8 | F-40-8 pre-install lenient acceptance | Low |

## What holds

- `get_grid_status` is read-only (`readOnly:true`, state hash unchanged) and
  forged summary keys are rejected at the schema boundary.
- Settlement/valuation read `state.gridQuality` via
  `gridQualityFactorFor` and `zoneNav`, never the observation summary.
- `validateRegisteredToolReference` catches `UNKNOWN_TOOL` and
  `EMPTY_REFERENCE` once the registry's 533 names are installed, and
  re-installing narrows rather than widens the set.

---

## Implementation status (2026-12-30)

Re-checked every finding against the current tree before editing. F-40-1,
F-40-2, F-40-3, F-40-4, F-40-5, F-40-7 and F-40-8 were already implemented in
the tree; F-40-6 still had two caller-level duplicate validations, which were
removed, and a reload regression test was added for F-40-8.

| Finding | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F-40-1 | Medium | Implemented and verified | `lat.md/spatial-internals.md` (`#Cell kernels` now states the live tick calls `sprayDepositCell` and only reserved advances remain opt-in) | `bun test tests/unit/engine/zone-commit-grid-delta.test.ts` → 5 pass (windy spray produces `damage01 > 0`) |
| F-40-2 | Medium | Implemented and verified | `src/farmbench/engine/spatial/grid-tick.ts` (world/seed-scoped pending delta maps, `queueZoneCommitDelta`/`drainZoneCommitDeltas`); `src/farmbench/engine/crop-zone-commit.ts` (`queueZoneRasterDeltas`, `writeZonePlots`, `applyZoneDECommit` take a scope); `src/farmbench/engine/scheduler/index.ts` passes `options.gridWorld ?? seed` | `bun test tests/unit/engine/zone-commit-grid-delta.test.ts` → 5 pass (scoped delta never drains into another world); `bun test tests/unit/engine/grid-audit-fixes.test.ts -t "GRID-05"` → 2 pass |
| F-40-3 | Medium | Implemented and verified | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` resolves and validates a state-supplied `enablingTool` and drops it on failure; `observe-views.ts` publishes through `noticeEnablingTool` | `bun test tests/unit/enabling-tool-integrity.test.ts` → 16 pass (`noticeEnablingTool drops a state-supplied unknown reference`; `get_observation never publishes a state-supplied unknown enabling tool`) |
| F-40-4 | Low | Implemented and verified | `src/farmbench/tools/registry/grid.ts#liveGridSummary` calls `lastGridTickStats(world)` | `bun test tests/unit/cross-session-cache-isolation.test.ts` → 6 pass (`get_grid_status reports the queried session own world tick stats`) |
| F-40-5 | Low | Implemented and verified | `lat.md/tool-plumbing.md#get_grid_status entry` now documents schema-boundary `VALIDATION_ERROR` for `limit > 25` and the handler `BATCH_TOO_LARGE` as a direct-handler defensive guard | Probe `/tmp/fb40/probe.ts` → `limit:26` returns `VALIDATION_ERROR`; forged keys return `VALIDATION_ERROR`; `get_grid_status` read-only |
| F-40-6 | Low | Implemented and verified | `src/farmbench/engine/observe-alerts.ts#finalizeAlert` resolves and validates once; `perennialPaybackAlerts` and `beneficialExpiryAlerts` now call `finalizeAlert` directly instead of `finalizeAlert(noticeEnablingTool(alert))` | `bun test tests/unit/enabling-tool-integrity.test.ts` → 16 pass, including full alert payload surfaces |
| F-40-7 | Low | Implemented and verified | `src/farmbench/engine/enabling-tool-integrity.ts` (`ToolVocabulary.actionsFor`, `UNKNOWN_ACTION`); `src/farmbench/tools/registry.ts#providerToolActions` publishes each tool's action vocabulary to `installRegisteredToolNames` | `bun test tests/unit/enabling-tool-integrity.test.ts` → 16 pass (`rejects an embedded action outside the tool vocabulary`; `accepts a registered action hint`) |
| F-40-8 | Low | Implemented and verified | `src/farmbench/engine/enabling-tool-integrity.ts` rejects blank references before install, mirrors the installed registry on `globalThis` so a reloaded module keeps names, provides `validateRegisteredToolReferenceStrict`, and `assertRegisteredToolsInstalled` guards registry construction and session boot | `bun test tests/unit/enabling-tool-integrity.test.ts` → 16 pass (blank rejected pre-install; reloaded module keeps installed names) |
| Observation: alias test | — | Implemented and verified | `tests/unit/enabling-tool-integrity.test.ts` resolves source references through `resolveEnablingTool` before validating, matching runtime resolution of `get_apiary_status` → `get_apiary_quality` | `bun test tests/unit/enabling-tool-integrity.test.ts` → 16 pass / 0 fail (previously 9 pass / 1 fail) |

Intentional behavior notes:

- Tissue damage from `sprayDepositCell` remains live by design (existing
  `zone-commit-grid-delta.test.ts` asserts `damage01 > 0` after a real spray);
  the stale `lat.md` claim was corrected instead of removing the live call.
- `validateRegisteredToolReference` still passes non-empty references through
  before install for bare state builders and unit fixtures, as documented in
  `lat.md/scoring.md`; the reload race is closed by the `globalThis` mirror
  and session boot asserts the registry is installed.
- No golden/reference artifacts were regenerated.

### Additional implementation details (paired pass)

- **F-40-7** action vocabularies are also published from `ToolDefinition.actions`
  (`src/farmbench/tools/registry-types.ts`) and from the action lists in
  `livestock.ts`, `apiary.ts`, `greenhouse.ts`, `predation.ts`,
  `sprayer-hygiene.ts`, `consultation.ts`, `animal-care.ts`,
  `crop-animal-expansion.ts`, `storage.ts` and `species-husbandry.ts`.
- **Observation alias gap:** `observe-alerts.ts` now writes
  `data.requires` as `manage_livestock action=assist_birth` instead of the
  bare non-tool literal `assist_birth`, and the source-literal test gate
  resolves references through `ENABLING_TOOL_NAME_ALIASES` before validating.
- **Action vocabulary semantics:** single-action tools accept only their own
  action in an embedded `action:` hint; multi-action tools use their declared
  list or input-schema enum.
- **Pre-existing unrelated test mismatch observed (out of scope):**
  `tests/unit/w3-observation.test.ts` expects
  `noticeEnablingTool('ACREAGE_SPOT_CHECK_FAILED') === 'get_fsa_payment'`,
  while the current tree maps it to `file_acreage_report` (asserted by
  `tests/unit/engine/v6-acreage-report-spot-check.test.ts`). Not modified.
