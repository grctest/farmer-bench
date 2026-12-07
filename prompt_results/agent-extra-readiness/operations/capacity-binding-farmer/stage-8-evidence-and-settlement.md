# Stage 8: Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that binding holds, or is it
cosmetic?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | Capacity, queued ids, seed fields |
| Reachable | Yes | Observation and envelopes |
| Executed | Yes (source) | Scheduler per tick |
| Effective | Yes | Bind-or-queue enforced |
| Observable | Yes | Diagnostics + ledger |
| Settled | Yes | Seed ledger posting once |
| Repeatable | Yes | Deterministic |

## Trace

- Diagnostics: `queuedWorkOrderIds`/`unfinishedWorkOrderIds`
  (`src/farmbench/runner/phase-advance.ts:96-105`).
- Capacity telemetry: `sessionOperatorTelemetry` reports `capacityResources`
  (`src/farmbench/runner/dispatcher.ts:616`).
- Settlement evidence: seed ledger entries `Crop seed use ...` from the tool
  (`registry-work-order-planting.ts:539-547`) and the scheduler
  (`scheduler/index.ts:1365-1377`), plus `seedSettled`.
- Evidence class: source-verified; **runtime not re-probed**. A fixed-seed year was not run to
  count bind-vs-queue events.

## Verdict

Functional by source. The evidence fields exist and are persisted; a runtime probe would be
needed to demonstrate the counts over 365 days.
