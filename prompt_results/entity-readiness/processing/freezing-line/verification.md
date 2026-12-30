# Verification — freezing line

Verified against the current working tree on 2026-12-29. All checks below are
`source-verified`. **No runtime probe was executed** (no explicit operator authorization),
so runtime behaviour remains **not re-probed**.

## Persona / probe parameters

- Seed: `1`
- Ruleset: `realism_v1` (`src/farmbench/engine/run-config.ts:236`)
- Opening scenario: `standard` (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`)
- Horizon: 365 days
- Probe: not run; no model provider; no `bun test`

## Prompt anchor resolution

| Anchor | Location | Status |
|---|---|---|
| `PROCESSING_LINES` | `src/farmbench/engine/value-added-processing.ts:61` | present, contains `freezing` |
| `buildProcessingLine` | `value-added-processing.ts:785` | present, called from `build_processing_line` |
| `processValueAddedBatch` | `value-added-processing.ts:945` | present, called from `process_value_added_batch` |
| `advanceProcessingNight` | `value-added-processing.ts:1299` | present, called from `labor-system.ts:565` |
| `MAX_PROCESSING_LINES` | `value-added-processing.ts:293` (= 6) | present |
| `SHELF_LIFE_SPOILAGE_SHARE` | `value-added-processing.ts:299` (= 0.6) | present |
| `finishedGoodPriceCentsPerKg` | `value-added-processing.ts:211` | present, 5 call sites |
| `finishedGoodSaleGate` | `value-added-processing.ts:667` | present, 5 call sites |
| `disposeExpiredFinishedGood` | `value-added-processing.ts:1413` | present |
| `decommissionProcessingLine` | `value-added-processing.ts:893` | present |
| `POSTHARVEST_LINES` | `src/farmbench/engine/postharvest.ts:47` | present, 5 lines |
| `POSTHARVEST_PROCESSING_WINDOW_DAYS` | `postharvest.ts:185` (= 7) | present |
| `postharvestProduceGrade` | `postharvest.ts:108` | present, used by `processHarvestLot` |
| `processHarvestLot` | `postharvest.ts:508` | present |
| `advancePostharvestNight` | `postharvest.ts:759` | present |
| `buildPostharvestLine` | `postharvest.ts:368` | present |
| `computeNav` | `src/farmbench/engine/scoring.ts:1141` | present |
| `buildObservation` | `src/farmbench/engine/observe.ts:5509` | present |
| `assertStateInvariants` | `src/farmbench/engine/state/invariants.ts:256` | present |
| `assertValueAddedState` | `src/farmbench/engine/state/invariants-extra.ts:1030` | present, wired at `invariants.ts:168` |
| `runTick` | `src/farmbench/engine/tick.ts` | present, runs `assertStateInvariants` by default (line ~122) |
| `valueAddedAlerts` | `src/farmbench/engine/observe-alerts.ts:2540` | present, wired in `observe-views.ts:7637` |
| `valueAddedObservation` | `observe-alerts.ts:2619` | present, wired in `observe.ts:6534` |
| `recordNightNotice` | `value-added-processing.ts:353` | present |
| `sell_direct` | `src/farmbench/tools/registry/market-channels.ts:499` | one registration |
| `sell_product` | `src/farmbench/tools/registry/markets.ts:1372` | one registration |
| `build_processing_line` | `src/farmbench/tools/registry/value-added-processing.ts:94` | one registration |
| `process_value_added_batch` | `tools/registry/value-added-processing.ts:116` | one registration |
| `get_value_added_status` | `tools/registry/value-added-processing.ts:193` | one registration |
| `dispose_expired_finished_good` | `tools/registry/value-added-processing.ts:326` | one registration |
| `decommission_processing_line` | `tools/registry/value-added-processing.ts:372` | one registration |

## Caller sweep (no zero-caller helper claims)

| Symbol | Live callers |
|---|---|
| `PROCESSING_LINES` | `value-added-processing.ts` (pricing/status/capacity), `observe-alerts.ts#valueAddedObservation`, `observe-views.ts`, `invariants-extra.ts` |
| `finishedGoodPriceCentsPerKg` | `tools/registry/value-added-processing.ts`, `market-channels.ts`, `markets.ts`, `observe-alerts.ts`, `observe-views.ts` |
| `finishedGoodSaleGate` | `community.ts`, `market-channels.ts`, `markets.ts`, `markets-specialty.ts`, `market-system.ts` |
| `processValueAddedBatch` | `tools/registry/value-added-processing.ts` |
| `buildProcessingLine` | `tools/registry/value-added-processing.ts` |
| `advanceProcessingNight` | `labor-system.ts:565` |
| `disposeExpiredFinishedGood` | `tools/registry/value-added-processing.ts` |
| `POSTHARVEST_PROCESSING_WINDOW_DAYS` | `postharvest.ts#pruneProcessedDays` |

## Migration/type checks (read, not executed)

- `README.md`, `CHANGELOG.md` read; the CHANGELOG's remediation wave matches the current
  source for the items listed as resolved in the prompt.
- `lat.md` design docs read directly under `lat.md/` (excluding `lat.md/tests/**` and
  `lat.md/.cache/**`): `crop-operations.md`, `marketing-channels.md`, `events-markets.md`,
  `machinery-labor.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`,
  `tool-domains.md`, `tool-plumbing.md`, `tools.md`.
- No `plans/` or `deferred/` file used to establish current status.
- No `agent-readiness*`, `code-quality*`, sales or environmental audit was read to establish
  current status; the prior `value-added-direct-marketing-farmer` findings were consulted only
  to confirm historical finding IDs (e.g. VA-01/VA-04/VA-05/VA-06 remain open).

## What this pass did not do

- No `bun test`, check chain or provider run.
- No `runtime-probed` claim; `committed-artifact` dated evidence was not treated as proof of
  current behaviour.
- No source, test, catalog, config or `lat.md/` file was modified.

## Outcome

- 13 findings recorded: 1 High, 5 Medium (incl. FRZ-05), 7 Low (incl. FRZ-12 adjacent and
  FRZ-13 calibration) — see [findings-and-fixes.md](findings-and-fixes.md).
- Overall verdict: **Partially functional** (technical support present; several gates
  incomplete; economics source-derived only).
