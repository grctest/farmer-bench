# Boundaries

Shape, size, phase and round-limit guards reject extreme inputs without crashing the session.

- **S** `src/farmbench/runner/tool-validation.ts#validateToolArgs` adds `dry_run` support checks and compiles schemas with a shared Ajv instance; `src/farmbench/runner/dispatcher.ts#invokeToolCore` checks JSON-serialisability and `MAX_ARGS_BYTES` (64 KiB) and rejects `undefined` values before idempotency hashing; 3-strike `LIMIT_REACHED` sets `lockedUntilPhase`.
- **R** wrong types are rejected with structured issues: `manage_consultation {action:123}` → issues `/action must be string`, missing `verb`, anyOf mismatch; `record_ancillary_income {amountCents:'not-a-number'}` → `/amountCents must be number`. Both returned `status:'rejected'` without reaching a handler, so no half-applied mutation occurred.
- **R** a 3,000-element `zones` array on `get_observation` was accepted (read-only tool, no crash); a 70-KB payload limit probe was not re-run in this pass. No session crash observed.
- **S** `src/farmbench/tools/registry-types.ts#isToolAvailableInPhase` and `toolStatusForCode` gate phase/availability; `PHASE_NOT_ALLOWED` on `sell_spot` in the wrong phase included an `enablingTool` in data (**R**).

Verdict: boundaries are robust for typed/known fields; unknown-key acceptance on generated tools is the boundary gap (FS-1).
