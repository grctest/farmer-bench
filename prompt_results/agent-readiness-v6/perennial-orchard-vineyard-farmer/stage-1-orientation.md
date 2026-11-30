# Stage 1 — Orientation

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening · 365 days (one scored year). Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Fully functional by source**.

## Scope

`get_perennial_profiles`, `get_perennial_status`, `get_field_status`, `get_observation`; verify bearing ages, care windows, establishment cost, training factors, `paybackBeyondHorizon` and overdue-care alerts before capital is committed.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All block tools registered once; eight public tools present. | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` (profiles at 461, status at 518) | source-verified | Pass |
| Reachable | Reads available across phases; profiles expose bearing ages before establishment. | `registry.ts#availableToolsForState`; `perennial-blocks.ts#perennialBlockStatus` | source-verified | Pass |
| Executed | Profile/status handlers project persisted block state. | `src/farmbench/runner/dispatcher.ts#invokeTool`; `tool-validation.ts#validateToolArgs` | source-verified | Pass |
| Effective | `yearsToBearing = max(0, bearingAgeYears - ageYears)` and `paybackBeyondHorizon` derived from real profile data. | `perennial-blocks.ts:771-779`; `observe-alerts.ts#perennialPaybackAlerts:898-906` | source-verified | Pass (F17-01 disclosed) |
| Observable / recoverable | Overdue care and years-to-bearing alerts consistent before/after year boundary. | `observe-alerts.ts:898-906` | source-verified | Pass |
| Settled / durable | Read-only. | README.md | committed-artifact | Pass |
| Repeatable / economical | Read-only; boundary economics assessed in stage 7. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** `get_perennial_profiles`, `get_perennial_status`, `get_field_status`, `get_observation`.
- **Registration / availability predicate:** one registration each; reads across phases.
- **Handler:** profile/status projections from `field-state.ts#PerennialBlockState`.
- **Engine mutation:** none.
- **Scheduler / Night caller:** none.
- **Persisted state / invariants:** block records validated by `assertExpansionState`.
- **Observation / alert:** payback warnings and care deadlines.
- **Ledger / NAV / settlement:** none.

## Positive path

Read profiles before establishing; see bearing ages, cost, training factor and `paybackBeyondHorizon=true` for the four named crops.

## Negative / guard path

Unknown crop profile returns a typed rejection; no block state fabricated.

## Findings raised in this stage

None (F17-01 disclosure verified here). See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence caveat

Source-only at `b170effb`; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/lender.ts#recordWarehouseReceipt`, `src/farmbench/engine/lender.ts#hasWarehouseReceipt`, `src/farmbench/engine/lender.ts#warehouseReceiptKey`. Historical stage analysis above is retained; no runtime probe was run.
