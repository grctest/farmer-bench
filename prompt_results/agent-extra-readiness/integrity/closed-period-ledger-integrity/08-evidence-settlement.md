# 08 — Evidence and settlement

**Stage question:** does a fixed-seed `--seed 1` year plus `tests/unit/engine/ledger.test.ts` show
balance and immutability holding in cash and state, or is the guarantee cosmetic?

## Evidence run

### Tests (`test-verified`, 2026-12-29)

```
bun test tests/unit/engine/ledger.test.ts tests/property/engine/ledger.test.ts \
  tests/unit/engine/period-close-watermark.test.ts \
  tests/unit/engine/ledger-invariant-journal.test.ts
→ 15 pass, 0 fail (952 expect() calls)
```

- `tests/unit/engine/ledger.test.ts` — chart of accounts, balanced posting + income, reject
  unbalanced/unknown/repeated/non-positive, reject posting at the closed tick.
- `tests/property/engine/ledger.test.ts` — 80 random balanced posting streams reconcile;
  60 random streams close cleanly into retained earnings.
- `tests/unit/engine/ledger-invariant-journal.test.ts` — forged rows, unregistered accounts,
  duplicate once keys, one-entry postings, and replay at the closed tick all rejected.
- `tests/unit/engine/period-close-watermark.test.ts` — same-tick post rejected, later-tick post
  allowed, `close_period` tool persists the seal and reports `periodStatus`.

### Fixed-seed dispatcher probe (`runtime-probed`, `--seed 1`)

`probes/probe-closed-period.seed1.ts` (output `probes/probe-closed-period.seed1.out`) executed:

1. Orientation: `get_balance_sheet`, `get_finance`, `get_credit_status`.
2. Live posting via `sell_machine` (cash 10,000,000 → 10,312,375; both ledger and finance agree;
   posting balanced).
3. Balance tamper: `assertLedgerBalanced` threw on a +1c row; live passed.
4. Trial balance parity: `get_balance_sheet.trialBalance` matched `trialBalanceCents`.
5. `close_period` twice: `OK` then `ALREADY_CLOSED`; income/expense cleared; `periodStatus.closed`
   true, `postable` false; marker present.
6. Unbalanced `postLedgerEntry`: rejected, state untouched.
7. Post-close same-tick `sell_machine`: refused (`HARNESS_ERROR`), state untouched.
8. `end_phase` after close: **uncaught TypeError, session wedged**.
9. Post-close later-tick `sell_machine`: **accepted**, `closed`/`closedAtTick` dropped,
   marker/watermark/trial-balance disagreement, `stateProbeAudit` says "ledger period is open".
10. Committed reference: `docs/reference/scripted-year-baseline.json` seed-1 year attempt and
    12/12 `ledgerBalanced: true` mechanic scenarios.

### Committed seed-1 reference (`source-verified` artefact)

`docs/reference/scripted-year-baseline.json`:
- seed-1 year attempt: `outcome: completed`, `profitCents: -23,045,970`, `harvestedCropLots: 0`
  (profitability is outside this narrow lens; recorded as context only);
- 12/12 mechanic scenarios report `ledgerBalanced: true`.

## Answer to the stage question

- **Balance in cash and state: holds.** Every observed posting balanced, trial balance matched
  cash, and the tamper check fails closed.
- **Closed-period immutability: does not hold.** The close is a tick watermark only, a later-tick
  post erases the seal, and a mid-phase close crashes the next `end_phase`. The "closed period
  cannot be mutated later" guarantee is cosmetic at year scale.

## Limitation

A full 365-day live dispatcher year was not run in this environment (a single simulated day costs
roughly 10s+ here). Year-scale evidence relies on the committed seed-1 reference artefact plus the
fixed-seed `--seed 1` probe covering the full posting/close/reopen path, as instructed.

