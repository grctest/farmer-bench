# Closed-period ledger integrity — audit report

Audit of `prompts/extra-prompts/integrity/12-closed-period-ledger-integrity-farmer.md` under one
narrow lens: **every posting keeps double-entry balance, and a closed period cannot be mutated
later**.

Re-derived from current source and a fixed-seed dispatcher probe on 2026-12-29.

## Overall verdict

**Not ready — double-entry balance holds, closed-period immutability does not.**

- Balance: `postLedgerEntry` rejects unbalanced postings before mutation, `assertLedgerBalanced`
  runs on every posting and at every state boundary, and `get_balance_sheet.trialBalance` matches
  the engine's `trialBalanceCents`. All 15 targeted ledger/period tests pass and the committed
  seed-1 reference shows `ledgerBalanced: true` on 12/12 mechanic scenarios.
- Immutability: closing a period mid-phase **wedges the session** — the next `end_phase` throws an
  uncaught `TypeError` from a live tick posting at the closed tick. A post at a later tick is
  accepted and **erases the `closed`/`closedAtTick` seal** from state, so the marker
  (`period_closed:<year>`), the watermark, and the trial balance disagree and `stateProbeAudit`
  reports "ledger period is open".

## Evidence classes

- `runtime-probed` — fixed-seed `--seed 1` dispatcher probe (see `probes/`).
- `source-verified` — traced live-caller chain in `src/`.
- `doc-verified` — read `lat.md/` design docs and repo `README.md`.
- `test-verified` — ran the named test files.

## Report contents

- [verification.md](verification.md) — method, probe output, source anchors, limitations.
- [01-orientation.md](01-orientation.md) — what the agent sees (ledger, trial balance, close marker).
- [02-posting.md](02-posting.md) — `postLedgerEntry` validation before mutation.
- [03-balance-check.md](03-balance-check.md) — `assertLedgerBalanced` live-caller chain.
- [04-trial-balance.md](04-trial-balance.md) — `trialBalanceCents` parity with the agent view.
- [05-period-close.md](05-period-close.md) — `closePeriod` seal and year immutability.
- [06-unbalanced-probe.md](06-unbalanced-probe.md) — unbalanced posting rejection.
- [07-post-close-probe.md](07-post-close-probe.md) — mutation after close (same tick and later tick).
- [08-evidence-settlement.md](08-evidence-settlement.md) — seed-1 evidence, tests, verdict.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with symbol-level fixes.

## Probe artefacts

- `probes/probe-closed-period.seed1.ts` — fixed-seed dispatcher probe.
- `probes/probe-closed-period.seed1.out` — captured JSON result.

