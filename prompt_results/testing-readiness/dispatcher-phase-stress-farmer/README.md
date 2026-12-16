# Dispatcher / phase-budget stress farmer - testing-readiness record

Prompt: `prompts/testing_prompts/07-dispatcher-phase-stress-farmer.md` (file 7 of 15).

## Scenario

- Fixed seed: `1`; drive a session through `createSession` and saturate each phase: max rounds, Night mutations, 3-strike lock, failing batches, reused `callId`s, excessive end-day transitions, multi-day sleep.
- Evidence labels: **source-verified** (read this session), **historical** (`CHANGELOG.md`). No **runtime probe**: FarmBench requires Bun and this environment has only Node, so no dispatcher session was executed.

## Documents

| Document | Covers |
|---|---|
| [phase-budgets-and-night.md](phase-budgets-and-night.md) | per-phase budgets, night gates, auto phase close |
| [idempotency-batches-sleep-commits.md](idempotency-batches-sleep-commits.md) | idempotency, batches, sleep/advance, result codes, commits |
| [findings-and-fixes.md](findings-and-fixes.md) | ranked findings with exact fixes |

## Headline

The dispatcher's budget, night and lock machinery holds up under source review. The one contract failure is batch semantics: the code applies calls independently (with no rollback) while the design docs still promise transactional rollback, and the documented 12-call round cap no longer exists.
