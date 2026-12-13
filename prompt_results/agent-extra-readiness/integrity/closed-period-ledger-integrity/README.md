# Closed-period ledger integrity farmer - agentic readiness audit (re-run)

Fresh audit of the current source for one narrow lens: **every posting keeps double-entry
balance and a closed period cannot be mutated later**. Prompt:
`prompts/extra-prompts/integrity/12-closed-period-ledger-integrity-farmer.md`. Output:
`prompt_results/agent-extra-readiness/integrity/closed-period-ledger-integrity/`.
Source-only audit: no dispatcher probe or season was run (runtime not re-probed).

## Verdict

**Fails the closed-period half; passes the double-entry half.** `postLedgerEntry` validates
entries, requires debits == credits and calls `assertLedgerBalanced` on every accepted posting,
and the invariant hub re-checks the journal on every validated tick. But the only live closer,
the `close_period` tool, immediately resets `ledger.closed` to `false`, so a "closed" period
accepts later postings and the marker prevents a second close. See `findings-and-fixes.md`
(0 Critical, 1 High, 0 Medium, 4 Low).

## Technical result

- Posting: `src/farmbench/engine/ledger.ts#postLedgerEntry` (`ledger.ts:146-256`) rejects a
  closed ledger (`:160-164`), validates accounts/amounts (`:604-623`), appends a monotonic
  `POST-` id and runs `assertLedgerBalanced(next)` (`:255`).
- Balance guard: `assertLedgerBalanced` (`ledger.ts:429-460`) checks global debits == credits
  and each posting; live callers are the posting path, the invariant hub
  (`engine/state/invariants.ts:1138`), the scripted runner (`runner/scripted.ts:1380`) and the
  public exports.
- Period close: `closePeriod` (`ledger.ts:545-600`) books balanced closing entries into
  retained earnings and marks `closed`/`closedAtTick`; with no income/expense balances it
  returns the marked ledger without asserting balance (`:580-582`).
- Tool: `src/farmbench/tools/registry/finance-tax.ts#close_period` (`finance-tax.ts:380-430`)
  calls `closePeriod` then stores `{ ...ledger, closed: false }` (`:397`) with a
  `period_closed:<year>` marker.

## Economic result

No price or yield rule changes. A reopened period strands post-close income/expense outside
retained earnings for the year, so reported period profit can disagree with the account
balances the agent sees - an accounting-integrity issue, not a re-calibration.

## Evidence and method

- Evidence classes: source-verified (file:line), committed-artifact (tests).
- No dispatcher probe was authorized. Fixed setup if run later: seed 1, invoke `close_period`,
  then a posting tool in the same tick, and compare `get_balance_sheet` before/after.
- Design docs read: `lat.md/finance.md`, `lat.md/invariants.md`, `lat.md/finance-night.md`,
  plus root `README.md`.

## Document index

| Stage | Doc |
|---|---|
| 1 Orientation, 2 Posting | [stage-01-02-orientation-and-posting.md](stage-01-02-orientation-and-posting.md) |
| 3 Balance check, 4 Trial balance | [stage-03-04-balance-and-trial-balance.md](stage-03-04-balance-and-trial-balance.md) |
| 5 Period close, 6 Unbalanced probe, 7 Post-close probe | [stage-05-07-period-close-and-probes.md](stage-05-07-period-close-and-probes.md) |
| 8 Evidence and settlement | [stage-08-evidence-and-settlement.md](stage-08-evidence-and-settlement.md) |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) |
| Verification | [verification.md](verification.md) |
