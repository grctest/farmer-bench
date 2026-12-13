# Stage 8 - Evidence and settlement

## Contract

Does a fixed-seed 365-day year produce observable evidence of correct waking,
or is the mechanic cosmetic?

## What works (source-verified)

- The wake path is on the real clock: `advanceSleepDays` drives
  `advanceInteractivePhase`, updates `session.run`, and returns a structured
  outcome that the dispatcher records on the sleep result
  (`runner/phase-advance.ts:294-382`; `runner/dispatcher.ts:1570-1600`).
- Tests reference the helpers (`quietDayHint`, `parseSleepRequest` indirectly)
  in `tests/unit/engine/enh-slice-28.test.ts` and
  `tests/unit/runner/agent-i-observability.test.ts`.
- The wake outcome is deterministic for a state (pure zone-alert computation
  plus the clock loop), so it is replayable.

## What is broken or missing

- No test asserts that a critical withdrawal or stress alert actually shortens
  a seeded multi-day sleep, that expired withdrawals stop waking (P-03), or
  that non-zone critical alerts are ignored by design (P-01).
- A fixed-seed 365-day run was **not re-probed** (batch rules), so there is no
  runtime receipt; the source trace is the evidence.

## Evidence

| Claim | Source |
| --- | --- |
| Live clock path | `phase-advance.ts:294-382`; `dispatcher.ts:1570-1600` |
| Tests present | `enh-slice-28.test.ts`; `agent-i-observability.test.ts` |
| Untested gaps | P-01, P-02, P-03 |

Runtime evidence: **not re-probed**; see `verification.md`.
