# Stage 8 — Evidence and settlement

**Design claim.** A fixed-seed `--seed 1` year plus the cited ledger tests should show balance and immutability holding in cash and state; the guarantee must not be cosmetic.

**Source-verified settlement summary.**
- `postLedgerEntry` (`engine/ledger.ts:141-200`) checks closed-period (`:147`), entry validity (`:152`) and debits==credits (`:164`) before appending a `POST-` record; it returns a new ledger (immutable style).
- `assertLedgerBalanced` (`:223-253`) is invoked by the invariant hub (`invariants.ts:987`) on Night close (`facade.ts:303-309`) and on persisted reads (`snapshot-storage.ts:343-348`), plus the scripted driver (`runner/scripted.ts:1350`).
- `trialBalanceCents` (`:270-278`) feeds `close_period` and `get_balance_sheet` (`finance-tax.ts:355,376`); both are registered tools.
- `closePeriod` (`:348-395`) sets `closed/closedAtTick` and is reached by the live `close_period` tool (`finance-tax.ts:308-330`); `postLedgerEntry` rejects later postings (`:147-151`).
- Test specifications: `tests/unit/engine/ledger.test.ts:17-82`, `tests/property/engine/ledger.test.ts:68-140`.

**What works (source-verified).** Double-entry balance is enforced at the mutation choke point and as a persisted-read invariant; closed-period immutability is a real throw. The prompt's "no closed-period guard / advisory guarantee" suspicion is false in current source.

**What is broken/missing for an agent.**
1. No closed-period status in the agent's observation or the two named tools (Stages 1, 4).
2. Closing mid-year traps Night settlement (Stage 5) — the tool is reachable but dangerous.
3. No test asserts post-close rejection (Stage 7); only source inspection verifies it.
4. **Probe blocker:** `bun` unavailable; no `--seed 1` dispatcher probe or `bun test` execution was performed, so no runtime cash/state observation is claimed.

**Settlement verdict.** Balance and period-close mechanics are live and enforced in source; observability, period-keying and test coverage are the remaining gaps. See [findings-and-fixes.md](findings-and-fixes.md).

**Evidence class:** source-verified. No runtime probe run.
