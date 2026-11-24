# Stage 6 — Evidence

Chain-audit reports and verification checks should sample the agent's records and pay for clean evidence.

## Intended behavior

`lat.md/compliance-trade#Chain audit and verification` describes audit reports and verification checks that sample logged actions.

## What works now (source-verified)

- **FS-3 FIXED (writer):** `record_chain_audit` is registered at `src/farmbench/tools/registry/foundation.ts:151-153` and handled at `:712,752`, so food-safety duties can be stamped. `get_chain_audit` remains readable.
- `evaluateVerificationCheck` (`src/farmbench/engine/verification.ts`) still samples logged actions (v3 verified).

## What is broken or missing now

- **FS-3 residual:** `chainAuditReport` (`src/farmbench/engine/chain-audit.ts`) still has no Night/score cash consumer, so passing audits earn nothing.
- **FS-9:** `verify_field` still requires work order + machine + operator (`src/farmbench/tools/registry/scheduler.ts`), gating lean food-safety checks.

## Exact fixes

1. Wire `chainAuditReport.summary` into a bounded Night compliance premium/penalty or `scoreFarmRun`.
2. Permit standalone food-safety check kinds without a work order/machine.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
