# Validation boundary audit — index

Read-only audit of the four trust boundaries and their reject-then-recover paths. Role: senior engineer hardening input boundaries without changing valid behavior. Nothing was edited.

## Evidence legend

- **source-verified** — checked against current code/docs.
- **runtime-probed** — command actually run; exit code quoted.

## Steps

1. [Inventory entry points](step-1-entry-points.md) — catalog, tool args, provider payloads, persisted reads.
2. [Check schema enforcement](step-2-schema-enforcement.md) — includes the **boundary-by-boundary acceptance/rejection matrix**.
3. [Verify transactional behavior](step-3-transactions.md) — invoke/batch rollback.
4. [Check error codes](step-4-error-codes.md) — stable rejection codes.
5. [Exercise malformed inputs](step-5-malformed-inputs.md) — fixed-seed probes.
6. [Validation](step-6-validation.md) — catalog/check/tests/`lat check`.

[Findings and exact fixes](findings-and-fixes.md).

## Verdict

**PARTIAL**: catalog loads, tool shape/schema checks, persisted reads and batch rollback are implemented as documented and the targeted suites are green (31 pass / 0 fail). Three gaps: generated tools without required-arg entries receive an **open** validation schema (documented as deliberate), provider payloads are only shape-checked at parse time (full schema enforced later at dispatch), and `parsePersistedState` checks only load-bearing shape rather than a closed schema (also documented). No malformed-input probe produced a partial state mutation.
