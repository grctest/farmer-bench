# 06 — Result codes and telemetry

**Result: HELD. Evidence label: source-verified** (no runtime probe).

## Design intent

`lat.md/error-model.md#Tool result codes`, `lat.md/runner-internals.md#Turn transcripts`: codes map consistently to agent-visible statuses and transcripts record attempts.

## Observed implementation

- `src/farmbench/tools/registry-types.ts:380-400` — `ToolStatus = 'ok'|'queued'|'partial'|'rejected'|'error'`; `toolStatusForCode` maps `QUEUED`→queued, `PARTIAL_FILL`→partial, harness faults→error, boundary/domain/canonical/known rejections→rejected, otherwise error.
- `src/farmbench/runner/dispatcher.ts:540-560` — `sessionOperatorTelemetry` counts tool calls and error codes from `session.transcript`, and reports `phase`, `roundsUsed`, `maxRounds`, work-order diagnostics and spatial checksum (`:554-558`).
- `src/farmbench/runner/failure-classification.ts:37-70` — `classifyFailure` distinguishes harness/provider failure from domain rejection; `NO_ACTION_POLICY = 'passive_completed'`.
- `src/farmbench/runner/observability.ts`, `timeline.ts`, `cli/commands/replay.ts`, `persistence/run-store.ts:264` — telemetry/reporting surfaces.

## Stale citation (F-2)

The prompt attributes `openRunStore` to `runner/observability.ts`, `runner/timeline.ts` and `cli/commands/replay.ts`. The definition is `src/farmbench/persistence/run-store.ts:264`; the three cited files are consumers. Citation drift only.
