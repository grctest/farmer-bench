# Stage 6 — Cost control

Lime, testing and application spend must be justified by a yield gain.

## Intended behavior

`lat.md/finance.md#Ledger` describes the cost postings for lime and tests.

## What works now (source-verified)

- Soil test posts a balanced ledger entry; `applyLimeWorkOrder` posts the lime expense (`src/farmbench/engine/crop-operations.ts:305-364`); VRA plans are audited (`src/farmbench/tools/registry/observability-variable-rate.ts:160-229`).

## What is broken or missing now

- No pH-specific ROI surface; LIME-3 keeps variable-rate spend from converting to soil change; LIME-8 means the "stale-aware" reapplication edge is outside the horizon.

## Exact fixes

1. Wire VRA lime (LIME-3) and publish a per-field pH spend/gain row in `get_profit_levers`.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
