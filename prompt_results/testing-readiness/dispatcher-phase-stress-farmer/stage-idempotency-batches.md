# Stage: idempotency, three-strike locks and transactional batches

Docs: `lat.md/tools.md` (Dispatcher sessions), `lat.md/runner-internals.md`
(Session snapshots and perturbation), `lat.md/tool-domains.md` (Result codes).

## Idempotency keys

`idempotencyKey` (`src/farmbench/runner/dispatcher.ts:900-919`) hashes
`{name, args, phase, day, yearIndex}`:
`native:<round>:<digest>` without a callId, `content:<callId>:<digest>` with one.
Consequences, source-verified:

- A reused `callId` with **changed args** cannot replay a stale result, because
  the digest changes. (The prompt's "must not replay" requirement holds.)
- A reused `callId` with the **same args** is served from cache only inside the
  same phase/day. After a phase advance (`idempotency.clear()` at
  `dispatcher.ts:1428, 1577, 1603, 806`) the same callId+args executes again. If
  the intent is exactly-once per callId, this is a gap. See DSF-04.
- Guard rejections (budget, unknown tool, payload...) also store under
  `raw-call-id:<callId>` (`:888-898`), which survives until the next phase clear.

## Three-strike lock

- `failureKey = name + canonicalHash({args})` from the **raw** args
  (`dispatcher.ts:1063-1069`).
- The third identical failing call is rejected with `LIMIT_REACHED` before
  execution (`:1250-1266`); a successful call clears the key (`:1618-1620`).
- The rejection publishes `lockedUntilPhase: 'next phase'` and
  `phaseLockRecovery`'s `clearingPhase`/`expectedRecoveryTick`
  (`:150-159, 1081, 1259`), and the lock clears on phase advance.
- Alias spelling bypasses the strike key: `{field_id:'F1'}` and `{fieldId:'F1'}`
  are the same call after `normalizeToolArgKeys`, but hash differently here, so
  an agent can evade the lock by alternating spellings. See DSF-02.

## `invokeBatch`

`invokeBatch` (`dispatcher.ts:1675-1816`) enforces:

- `MAX_TOOL_CALLS_PER_ROUND = 12` (`BATCH_TOO_LARGE`, `:1679-1688`).
- `end_phase`/`end_day` must be last (`PHASE_ADVANCEMENT_NOT_FINAL`, `:1689-1703`).
- A certification exam must run alone (`:1704-1717`).
- One `snapshotSessionMutable` before the loop (`:1718`), and
  `restoreSessionMutable` on the first failure (`:1748`), which restores run
  state, round counters, idempotency, transcript tail, deep-cloned grid store and
  the store checkpoint (`session-snapshot.ts:67-160`). Failure counts and locked
  calls are kept monotonic so rollback cannot erase strikes.
- Durable rows are truncated back to the snapshot checkpoint
  (`session-snapshot.ts:151-159`), so a failed batch leaves no phantom phase.
- One round is charged for the whole batch (`:1762-1767`), not one per call.

Gaps found:

- After a failure the loop breaks, so the returned array is shorter than the
  request. The unexecuted calls have no envelope at all. See DSF-03.
- Calls before the failure are rewritten to
  `ok:false, status:'rejected', code:'VALIDATION_ERROR'` with
  `data.reason = 'ROLLED_BACK'` (`:1802-1814`), even when the call actually
  succeeded (and was rolled back). The rollback is honest, the code is
  fabricated. See DSF-10.
