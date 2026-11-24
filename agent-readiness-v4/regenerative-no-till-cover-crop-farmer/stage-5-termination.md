# Stage 5 — Termination (v4)

## Intended behavior

`prompts/22-regenerative-no-till-cover-crop-farmer.md` §3.5 asks for `terminate_intercrop`, the per-species N credit, residue return, `get_intercrop_status`, and a useful refusal when a `till` order is attempted on a no-till field.

## Current state

**Works (source-verified, runtime not re-probed).** `terminateIntercrop` banks the published per-species credit (`src/farmbench/engine/intercropping.ts:257-270`; RN-6) and is gated by a 30-day maturity rule via `coverTerminationReady` (`:408-420`, `INTERCROP_MIN_TERMINATION_AGE_DAYS`). Zoned cover termination banks N through the nutrient flux (`src/farmbench/engine/crop-operations.ts:803-887`; RN-12). The formerly stale "cover_ready" alert and `terminate_intercrop` lever are now **closed**: `coverTerminationReady` gates the alert (`src/farmbench/engine/observe-alerts.ts:958`) and the lever (`src/farmbench/engine/profit-opportunities.ts:400`), so a terminated cover no longer sends the agent to a failing action (RNV-1 FIXED).

**Broken/missing.** RN-7: a `till` order on a `no_till` field is refused with `TILLAGE_SYSTEM_CONFLICT` but **no human-readable reason** and only for `no_till`, not `strip_till` (`src/farmbench/tools/registry-work-orders.ts:191-196`); there is no engine-level recheck in `applyFieldOperationCompletion` (`src/farmbench/engine/crop-operations.ts:1103`). Whole-field `terminate_cover` work orders still use the flat `coverCropNitrogenCredit` estimate rather than the per-species credit (v3 residual, out of the persona's direct path).

## Fix

Extend the refusal to policy-derived systems with a `reason`, mirror it in the engine, and use per-species credits on the whole-field path. Exact fix in `findings-and-fixes.md`.

## Verdict

Termination and its N/residue benefits are live and the stale signal is gone; till-refusal honesty is the remaining gap.
