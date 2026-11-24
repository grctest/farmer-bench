# Stage 5 — Verification

Verification checks sample logged actions; chain-audit reports should price missing records.

## Intended behavior

`lat.md/compliance-trade#Chain audit and verification` describes checks sampling logged actions and chain-audit reports with priced findings.

## What works now (source-verified)

- **RL-8 FIXED:** `record_chain_audit` is registered (`src/farmbench/tools/registry/foundation.ts:151-153,712,752`), so crop-duty evidence can be stamped through the public surface.
- `evaluateVerificationCheck` (`src/farmbench/engine/verification.ts`) still samples `loggedActions`.

## What is broken or missing now

- **RL-2:** an empty log is invisible to verification (conditional at `scheduler.ts:633-639`).
- **RL-3:** `missing_record:` findings have no priced branch, so a missing record costs nothing directly.
- Chain-audit reports remain advisory-only with no cash/score consumer.

## Exact fixes

1. Always pass `loggedActions` (default `[]`).
2. Add a bounded priced re-filing branch keyed on `missing_record:`.
3. Wire `chainAuditReport.summary` into a bounded audit credit/penalty.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
