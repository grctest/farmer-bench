# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year show cash and ledger reconciling at every posting, or is the check advisory?

## Source-level evidence (runtime not re-probed)

- The check is not advisory: `assertLedger` throws a `TypeError` on mismatch (`invariants.ts:1139-1143`), the dispatcher turns a hub throw into a rejected tool envelope without committing (`dispatcher.ts:1540-1554`), and a tick throw fails the attempt (`tick.ts:116-118`).
- Every money writer in `src/farmbench/engine` either reads `accountBalanceCents` after posting or posts a cash leg exactly matching an arithmetic update, so the parity holds on writer-produced state (spot sale `markets.ts:1049-1108`; pay/accrue callers `automation.ts:458-469`, `compliance-night.ts:67-81`, `transfers-night.ts:389-401`, `livestock-husbandry.ts:1704-1715`; term loans `finance.ts:150-191`).
- The scripted regression driver independently asserts ledger balance at `src/farmbench/runner/scripted.ts:1380`.
- `lat.md/validity.md` shows no validity gate that reads ledger cash parity; enforcement is the hub throw, not a publication gate. That is consistent - a reconciled run never reaches the gates with a bad ledger.

## What is missing for a fully evidenced claim

- No fixed-seed run artifact is cited because the overnight rules forbid dispatcher probes and the test suite; runtime behavior is **not re-probed**. The decisive probe would be a `--seed 1` session that posts a sale, a receivable settlement and a term loan and reads `cashCents` against the ledger after each call; expected result: equality at every step, with a deliberately corrupted `cashCents` rejected as `INVARIANT_VIOLATION`.
- The forged-accounts scenario in `L-01` cannot be produced through the tool surface at all; it is a persisted-state tamper scenario that the current invariant fails to catch.

## Verdict

Source-verified as live and fail-fast; season-level evidence remains future work (environment restriction, not a source finding).
