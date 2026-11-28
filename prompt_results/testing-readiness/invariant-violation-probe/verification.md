# Verification log — invariant probe

All entries produced in this re-audit against the current tree.

| Check | Method | Result | Evidence |
|---|---|---|---|
| Hub calls `assertCoverageInvariants` | source read | `invariants.ts:153–163` | source-verified |
| Hub checks `WORK_ORDER_OPERATIONS` | source read | `invariants.ts:707` | source-verified |
| `noteMaskFallback` has no `recordFallbackWarning` | source read | `work-orders.ts:776–781` | source-verified |
| Production callers omit `onNote` | source read | `scheduler/index.ts:387`, `registry/scheduler.ts:553` | source-verified |
| `managerFor` heals bad ids | source read | `delegation.ts:73` | source-verified |
| `endPhase` validate cadence | source read | Night-only default | source-verified |
| `assertDomainCapabilities` at createRun | source read | `facade.ts:187` | source-verified |
| `enabled`/`present` share arrays | source read | `active-domains.ts:49–105` | source-verified |
| Batch rollback / session usability | source read | `dispatcher.ts:1640–1690` | source-verified |

Provider-free; no workspace file outside the eight assigned folders modified.
