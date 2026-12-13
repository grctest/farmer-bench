# Verification - tool-result-truncation-auditability farmer

## Environment and mode

- Workspace: `/workspace/farmer-bench` only.
- Batch rules: `prompt_results/_rerun/RULES.md` - source-only audit, no
  dispatcher probes, no live model, no full test suite, no edits outside the
  target folder.
- Runtime behavior: **not re-probed**. No oversized read was executed.
- Mount health: no Input/output error (EIO) encountered; no path skipped.

## What was verified (source reads)

| claim | method | result |
|---|---|---|
| Bounding has a live caller | `runner/dispatcher.ts:979` | verified |
| Cap value | `runner/limits.ts:21-22` | 512 KiB |
| Envelope fields | `runner/dispatcher-transcript.ts:277-288` | verified |
| Estimator conservatism for plain JSON | `dispatcher-transcript.ts:127-181` | verified; `toJSON` hole (TR-04) |
| Digest determinism and recomputability | `core/canonical.ts:8,56-64` | verified; throws on some JSON-legal values (TR-01) |
| Critical slice content and caps | `dispatcher-transcript.ts:192-250` | verified; unbounded size (TR-02), severity bias (TR-03) |
| Cache/truncation ordering | `engine/observe.ts:699-757`; `runner/observability.ts:342-468`; `runner/dispatcher.ts:973-995` | no reintroduction path |

## What was not verified

- An actual oversized payload through the dispatcher, the digest verification
  against an original, and the envelope size with fat critical records were not
  observed (no run authorized).
- The `canonicalHash` throw is reasoned from the rejection rules, not from an
  executed call.

## Queries used (scoped to the workspace)

- `boundToolResultData|estimateJsonBytes|decisionCriticalPreview|MAX_TOOL_RESULT_BYTES`
- `canonicalHash|canonicalStringify|CANONICAL_VERSION`
- `cachedObservation|applyAgentObservability|LAST_PROJECTED_OBSERVATION`
- `recordTranscriptEntry|MAX_TRANSCRIPT_ENTRIES`
