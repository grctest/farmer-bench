# Verification

How this audit was produced, what was checked, and what was not.

## Scope and setup

- Prompt: `prompts/extra-prompts/operations/06-zone-commit-farmer.md`.
- Target: `prompt_results/agent-extra-readiness/operations/zone-commit-farmer/`.
- Declared setup: seed `1`, ruleset `realism_v1`, standard diversified opening, 365-day horizon.

## Method

- Read the permitted design docs (all non-test `lat.md` docs plus `README.md`), with emphasis on `lat.md/scheduler.md#Coverage encoding and zone commits` and `lat.md/engine-support.md#Zone commits and spatial health`.
- Traced source: `engine/scheduler/zone-commit.ts` (full), `engine/crop-zone-commit.ts` (`applyZoneDECommit` and the harvest/plant paths), `engine/scheduler/work-orders.ts` (`commitZone`, `newlyCompletedZones`, `isZoneComplete`, `advanceWorkOrder`), `engine/scheduler/index.ts` (dispatch loop zone commits, final state reconciliation, completion settlement), `engine/crop-operations.ts#applyFieldOperationCompletion`, `engine/spatial-nutrients-spray-health.ts`, `engine/spatial/grid-tick.ts`, `engine/observe.ts` and `engine/observe-views.ts`, `tools/registry/observe.ts`, `tools/registry-work-order-zones.ts`, `tools/registry-work-orders.ts`, `tools/tool-codes.ts`.
- Cross-checked test intent by reading (not running) `tests/unit/engine/work-orders-zones.test.ts`, `tests/unit/engine/enh-zoned-harvest-settlement.test.ts`, `tests/unit/engine/enh-slice-06.test.ts`, `tests/unit/engine/enh-flower-cut-settlement.test.ts`.

## What was NOT done (and why)

- **No runtime probes** (no fixed-seed dispatcher probe), per the batch rules; behavior is source-derived and marked not re-probed. `FB-06-01` in particular is a source trace that deserves a probe when allowed.
- **No test suite or check chain** was run.
- **No edits** to source, tests, catalogs, configuration or `lat.md/`; only this target folder was written.

## Environment

- The workspace mount was fully readable; no EIO errors were encountered on any path used here.

## Confirmation summary

| Guarantee | Status |
| --- | --- |
| Zone coverage and multiplier inputs visible | Partial (`FB-06-04`) |
| `zoneFactor` composes to the legacy multiplier | Verified algebraically in source |
| `applyZoneCompletion` folds one zone and stamps the bit | Verified in source |
| Repeated completion is a no-op | Verified in the helper; not honored by the caller (`FB-06-02`) |
| Partial zone commit refused | Verified, as `TypeError` (`FB-06-03`) |
| Whole-field multiplier composes correctly | Verified for field scalars; inventory side effects lost (`FB-06-01`) |
| Spatial health changes once | Verified for the bit-controlled path; D/E guard caller-dependent |
| Inventory from zone commits survives the tick | **No** - `FB-06-01` |

## Limits

Source reading cannot prove runtime behavior. `FB-06-01` follows from four source facts (inventory mint, zoneFieldState assignment, inventory override, skipped re-settlement) but was not observed in a live run; the direct tests call `applyZoneDECommit` in isolation, so they cannot catch the reconciliation loss. Exact pH composition is only approximately equal because of per-commit rounding.
