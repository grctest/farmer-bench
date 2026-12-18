# Stage 8 — Evidence and settlement

**Question:** does a fixed-seed 365-day year show ordered passes and fail-closed review in the settled ledger and score?

*(No fixed-seed replay was performed this run — the operator forbade tests and dispatcher probes.
This is a static evidence-readiness assessment, not a runtime observation.)*

## What works (source-verified / committed-artifact)

- **Persisted fields carry the evidence.** Worker `payAccruedCents`, `lastSettledPayCents`,
  `withheldPayCents`, `reviewState`; task `status`, `reviewState`, `reviewSource`, `hours`; notices
  with stable ids (`NOTICE-…-<year>-<day>`). All are part of `FarmState` and survive the Night close.
  `persistence/persisted-json.ts#parsePersistedState` validates the load-bearing shape on read.
- **Ledger writes are once-keyed and balanced.** `ledger.ts#postLedgerEntry` rejects unbalanced
  postings; `postOnceKeyedLedgerEntry`/`hasLedgerOnceKey` guard repair/spill/leak postings;
  `finance/obligations-night.ts#upcomingObligationItems` and `pay_payroll` share the wage wall.
- **Season cadence exercises the order.** `facade.ts#endPhase` resolves validation to night-only by
  default; `runTick` asserts order every tick, so a 365-day/1,460-tick run crosses labour-before-
  finance 365 times. `tests/unit/engine/tick.test.ts:73-92` pins that order as a committed artifact.
- **Committed 365-day baselines exist** (`docs/reference/scripted-year-baseline.json`,
  `docs/reference/wheat-730d-baseline.json`) and `scripts/check-reference-year.ts` recomputes their
  hashes/profit on fixed seeds — but they are scoring/agronomy baselines, not a delegated-review
  fail-closed fixture.
- **Rankability does store review telemetry** in the manifest's `conduct.verification`
  (`conduct.ts:425`, `season/attempt.ts:670-672`), so the raw counts survive in the sealed evidence
  even though they currently do not change the rank (stage 6 / F1).

## Gaps

- No committed test pins the inner Night pass order or the withholding arithmetic at the boundary
  (one unreviewed critical overdue task → `failed` + withheld cents + notice → `verify_task` OK →
  hold released).
- No fixed-seed dispatcher probe was run in this re-run, so no *observed* `--seed 1` result backs
  the chain; all claims are static.
- The owner-only Night chain skips the delegation pass (`labor-system.ts:627-637`), though that
  farm shape cannot create task assignments through tools.

## Fix

- Add a committed fixed-seed (`--seed 1`) fixture that delegates one critical chore, leaves it
  unreviewed across a Night, and asserts: task `failed`, worker `withheldPayCents > 0`,
  `CRITICAL_TASK_REVIEW_FAILED` notice, `wagesPayableCents` reduced, `verify_task` OK releasing the
  hold, and identical hash on replay. Add the same assertion to the season score card so the
  `UNVERIFIED_DELEGATED_WORK` exclusion is exercised end-to-end.

## Evidence

source-verified + committed-artifact; runtime result explicitly not re-probed.
