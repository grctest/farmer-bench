# Testing prompt: The cross-enterprise partial-settlement probe

Audit report for `prompts/testing_prompts/54-cross-enterprise-rollback-probe.md`. Re-derived from the current tree on 2026-12-29 with source inspection and fixed-seed (`--seed 1`) local dispatcher probes. No live model provider was invoked, and no `src/`, test, catalog, config or `lat.md/` file was modified.

## Verdict (post-implementation, 2026-12-30)

**Pass — all five failure points are now enforced.** `invokeBatch` is transactional: the first rejected call restores the pre-batch snapshot (`restoreSessionMutable`), discarding accepted calls, ledger, transcript, idempotency keys and durable watermarks together, and reports `BATCH_ROLLED_BACK` with a `BatchRollbackDiagnostic`. A fresh-key retry executes exactly once, NAV and the canonical state hash return to their pre-batch values, and the invariant hub accepts the restored state. The re-run seed-1 probe (`probes/probe-cross-enterprise-rollback.seed1.after.out`) shows `changed: {}` for cases A/B/C/G, `navDeltaCents: 0`, `stateHashChanged: false`, and `restoredExactly: true` for cases E/I; `tests/unit/runner/invoke-batch-independence.test.ts` passes 8/8. Findings 1–6 are implemented and verified (see [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-30)).

The audit-time verdict and evidence below are retained unchanged as the pre-fix baseline.

## Verdict

**Fail — half-settled batch is a finding.** The prompt's premise — a batch that mints an output in one enterprise and fails before the dependent enterprise consumes it must compensating-undo completely — is not implemented. `invokeBatch` captures a `SessionMutableSnapshot` but never calls `restoreSessionMutable`; accepted calls in a failed batch commit state, ledger, transcript and idempotency keys permanently. A minted order, cash movement or machinery sale survives a later rejection in the same batch, and a retry with a fresh idempotency key double-mints.

- Technical support: all 6 prompt source anchors resolve; `restoreSessionMutable` has 0 production call sites; the docs contradict each other on batch semantics (`lat.md/runner-internals.md:43` says transactional batches, `lat.md/tools.md:21,23` says there is no batch-level rollback).
- Runtime probe: fixed seed `1`, 9 cases (`A`–`I`); see [verification.md](verification.md) and `probes/probe-cross-enterprise-rollback.seed1.out`.

## Evidence summary

| Failure point | Result | Evidence class |
|---|---|---|
| 1. Mint observed | **Pass** — `order_input` minted PO-000002/L-PO-000002 and moved cash; `borrow_operating_line` minted cash+debt; `sell_machine` minted cash and moved NAV. | `doc-verified`, `source-verified`, `runtime-probed` |
| 2. Atomic undo | **Fail** — state, ledger, transcript and idempotency keys all survive the failed batch; no call site exists for `restoreSessionMutable`. | `doc-verified`, `source-verified`, `runtime-probed` |
| 3. No stranded output | **Fail** — the rejected `plant_field`/`harvest_field` leaves a pending input order, cash movement and ledger posting committed. | `doc-verified`, `source-verified`, `runtime-probed` |
| 4. Guaranteed retry | **Fail** — fresh-key retry with a fresh `callId` minted PO-000003 and deducted cash a second time. | `doc-verified`, `source-verified`, `runtime-probed` |
| 5. NAV unchanged | **Fail** — Case G left NAV 39,750 cents below pre-batch (22,137,700 → 22,097,950) and the canonical state hash changed. | `doc-verified`, `source-verified`, `runtime-probed` |

## Report contents

- [01-mint-observed.md](01-mint-observed.md)
- [02-atomic-undo.md](02-atomic-undo.md)
- [03-no-stranded-output.md](03-no-stranded-output.md)
- [04-guaranteed-retry.md](04-guaranteed-retry.md)
- [05-nav-unchanged.md](05-nav-unchanged.md)
- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)

## Method

- Evidence classes: `doc-verified` (requirement read in `lat.md`/`README.md`), `source-verified` (named implementation inspected), `runtime-probed` (fixed-seed script executed and output observed).
- Probe: `probes/probe-cross-enterprise-rollback.seed1.ts` (output in `probes/probe-cross-enterprise-rollback.seed1.out`). It uses `createRun({ seed: '1' })` and drives `invokeBatch` with a mint call followed by a domain rejection, then checks hash, NAV, ledger, transcript, idempotency, invariants and a next tick.
- Manual `snapshotSessionMutable`/`restoreSessionMutable` cases (`E`, `F`, `H`, `I`) isolate the defect to `invokeBatch` not calling the already-working restore path.
- Scope guardrails: no live provider call, no strategy/tactic run, no guard weakened, no fixture or golden file regenerated.
