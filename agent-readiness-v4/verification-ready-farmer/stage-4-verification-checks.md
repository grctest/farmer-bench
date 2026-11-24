# Stage 4 — Verification checks (verification-ready, v4)

`verify_field` still evaluates real work settings, but finding pricing and the no-log guard are unchanged from v3.

**Works.** `evaluateVerificationCheck` (`src/farmbench/engine/verification.ts`) still evaluates the check kinds with downstream mutations; `verify_field` (`src/farmbench/tools/registry/scheduler.ts`) posts real rebook/feed corrections for priced kinds (e.g. `extraCostCents: 1500` at `:789`, `5000` at `:840`).

**Still broken.** `verify_field` builds `loggedActions` only when `state.extendedSystems?.operationsLog !== undefined` (`scheduler.ts:637-643`) and `evaluateVerificationCheck` guards `input.loggedActions !== undefined` (`verification.ts:137-142`), so silence remains a free PASS (VRF-1). `missing_record` findings still leave `extraCostCents: 0` with `downstreamCode: 'VERIFY_ISSUE'` (`scheduler.ts:734-737`) and no owner-rework pay (VRF-2). `calibration_check` still depends on `machine.calibrationDays` with no in-year seeding (VRF-9), and `stand_count` still builds a `seedUnits: 0` follow-up order with `VERIFY_RESEED` (`scheduler.ts:739,752`; VRF-10). All source-verified, runtime not re-probed.
