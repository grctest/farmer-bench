# Stage 4 — Discharge

**Question:** Does `debtDischarge` clear eligible debt once and does the ledger balance?

## Evidence matrix

| Gate | Status | Evidence (class) | Exact symbol |
|---|---|---|---|
| Exposed | PASS | source-verified | `get_insolvency_status` publishes `dischargedCents` and `remainingDebtCents` (`finance.ts:1813–1814`) |
| Reachable | PASS | source-verified | reached only under a non-null bankruptcy reason / forced basis |
| Executed | PARTIAL — the discharge is computed in the pure helper and in the manifest, but **no tool posts a debt write-off**; the harness returns `ledgerEntries` without posting them | source-verified | `fsa.ts#debtDischarge` (227); `attempt.ts:213–223` builds entries but no `postLedgerEntry` consumes them |
| Effective | PASS | source-verified | `discharged = min(owed, recovered)`; `remaining = owed - discharged >= 0` (fsa.ts 237–241), inputs validated finite/non-negative |
| Observable & recoverable | PASS | source-verified | discharged/remaining disclosed read-only |
| Settled & durable (one terminal cash post, replay-identical hashes) | FAIL for agent-operability — the terminal settlement lives in the season manifest, not in a provider-visible mutating tool; no `postLedgerEntry` call consumes `ledgerEntries` | source-verified | `season/attempt.ts#terminalSettlementPosting` (197–229); sole caller `attempt.ts:636`; `lat.md/scoring.md` (line 29) documents "returning balanced ledger entries", not posting |
| Repeatable & economical | PASS | source-verified | read-only recompute; each attempt has its own opening state |

**Stage verdict:** arithmetic discharge is **fully functional**; the **durable, agent-
operable terminal posting is absent — FSA-01 (the one open finding)**.

## Complete trace

- **Public tool / action:** `get_insolvency_status` (read-only). There is **no** agent tool
  named `declare_bankruptcy`, `liquidate`, `discharge_debt` or `settle_insolvency`: a scan
  of all `name: '…'` entries in `src/farmbench/tools/registry/*.ts` finds only
  `get_insolvency_status` in the insolvency path. The `settle_*` tools that exist
  (`settle_elevator`, `settle_option`, `settle_negotiated_sale`, …) are unrelated
  commercial settlements.
- **Registration & availability:** status tool order 36.5 (`finance.ts:1775`), phase `*`,
  `readOnly:true`; admitted via `registry.ts#providerVisibleTools`, available every
  phase and after termination (`invoke-guards.ts:17–24`).
- **Handler:** `finance.ts:1785–1819`; returns unchanged state and a read-only
  `dischargedCents`/`remainingDebtCents`.
- **Engine mutation:** none by any insolvency tool. `debtDischarge` (fsa.ts 227–242) is
  pure. `terminalSettlementPosting` (`attempt.ts:197`) computes a settlement and returns
  `{ settlement, ledgerEntries, cashAfterCents }` — it does **not** call `postLedgerEntry`
  and does **not** write `state.finance.cashCents`; `cashAfterCents` is only
  `state.finance.cashCents + payout` (227).
- **Scheduler / Night caller:** no Night system posts terminal discharge. The only caller
  of `terminalSettlementPosting` is `season/attempt.ts:636` inside `executeAttempt`, after
  `scoreFarmRun`, and only when `navBasis === 'forced'` (634–635). Holding attempts return
  `undefined` (202) so golden/reference artifacts stay unchanged (`lat.md/scoring.md`
  29, 103).
- **Persisted state & invariants:** discharge does not mutate `finance.debtCents` or any
  ledger account in state. Invariants that constrain the surrounding finance state are
  `invariants.ts#assertStateInvariants` (defaulted loan 1291–1298, failure record
  1314–1328, non-negative counters 1551–1556) and `ledger.ts#assertLedgerBalanced`,
  `#postLedgerEntry` (balanced-posting guard, `lat.md/finance.md#Ledger` 11–15). The
  manifest entry `AttemptSettlementManifest.terminalSettlement` (`attempt.ts:188–190`)
  carries `TerminalSettlementPosting` (180–184).
- **Observation / alert:** status tool discloses discharge; `get_upcoming_obligations`,
  `project_cash_flow`, and the `finance` high-severity alert expose the payable wall that
  precedes insolvency (`lat.md/finance.md#Obligations, tax, and bankruptcy` 63).
- **Ledger / NAV settlement:** the only ledger entries associated with the terminal
  settlement are the manifest's balanced pair `{cash debit payout, capital_gains credit
  payout}` (`attempt.ts:213–223`), computed but never posted. `postLedgerEntry`
  (`src/farmbench/engine/ledger.ts`) is not invoked with these entries anywhere in
  `src/farmbench` (verified by search). NAV basis selection: `forced` when the outcome is
  not `completed` (`attempt.ts:634–635`).
- **Exact source symbols:** `fsa.ts#debtDischarge` (227), `#insolvencyRecovery` (257);
  `scoring.ts#terminalSettlementPayout` (1702); `season/attempt.ts#terminalSettlementPosting`
  (197), `#AttemptSettlementManifest` (188), call site (636); `ledger.ts#postLedgerEntry`,
  `#assertLedgerBalanced`; `finance.ts:1775–1821`.
- **Evidence class:** source-verified; runtime **not re-probed**.

## Why this is FSA-01 (Medium), not Critical

Detection, priority, recovery and discharge arithmetic are all live, state-derived and
single-pass, and the read-only status tool discloses them. What is missing is the
**agent-operable terminal action**: a provider-visible mutating tool that, once at the
terminal condition, posts the forced-liquidation payout and discharge exactly once. The
current path is a harness/manifest computation attached after the run, so a model playing
the season cannot "settle" the recovery through tool calls. Severity is therefore Medium
(agentic-operability gap), consistent with the prompt's post-remediation note. Exact fix
and regression scenarios are in `findings-and-fixes.md`.
