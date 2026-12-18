# Stage 3 — Recovery

**Question:** Does `insolvencyRecovery` compute a single recovery amount feeding
`terminalSettlementPayout`?

## Evidence matrix

| Gate | Status | Evidence (class) | Exact symbol |
|---|---|---|---|
| Exposed | PASS | source-verified | `get_insolvency_status` publishes `recoveredCents` (`finance.ts:1812`) and `payoutCents` (1815) |
| Reachable | PASS | source-verified | computed only after a non-null `bankruptcyReason` for the status tool, and in the harness manifest |
| Executed | PASS | source-verified | `terminalSettlementPayout` calls `insolvencyRecovery` once (scoring.ts 1719) and derives `creditorSettledCents`/`residualAssetsCents`/`payoutCents` (1740–1748) |
| Effective (from creditor/state truth) | PASS | source-verified | inputs are forced-liquidation NAV buckets from `terminalNavAssessment`, not tool args; `isInsolvent` rejects negative/non-finite inputs (fsa.ts 194–206) |
| Observable & recoverable | PASS | source-verified | `recoveredCents`, `dischargedCents`, `remainingDebtCents`, `payoutCents` disclosed |
| Settled & durable (one post, replay-identical) | PARTIAL — computed once per attempt in the manifest; **no agent-callable post**, and `payoutCents` is clamped to `residualAssetsCents` rather than posted to ledger | source-verified | `attempt.ts#terminalSettlementPosting` returns `ledgerEntries` but never calls `postLedgerEntry` with them; FSA-01 |
| Repeatable & economical (no second recovery) | PASS | source-verified | read-only tool returns unchanged state; each attempt starts from its own opening state |

**Stage verdict:** recovery computation is **fully functional** as a pure, single,
state-derived calculation. **Single terminal posting is NOT agent-operable** — tracked as
FSA-01 (see stage 4 and `findings-and-fixes.md`).

## Complete trace

- **Public tool / action:** `get_insolvency_status` (read-only, no args) exposes
  `recoveredCents`, `dischargedCents`, `remainingDebtCents`, `payoutCents`.
- **Registration & availability:** `financeToolEntries` order 36.5, `phase:'*'`,
  `readOnly:true`; `registry.ts#providerVisibleTools`/`#availableToolsForState`. Post-term
  the tool remains callable because `isTerminatedCallBlocked` allows `readOnly===true`
  or `get_` names (`src/farmbench/runner/invoke-guards.ts:17–24`).
- **Handler:** `finance.ts:1785–1819`; `settlement = terminalSettlementPayout(...)`,
  `recovery = reason === null ? undefined : settlement?.insolvency`.
- **Engine mutation:** none in the tool. `insolvencyRecovery` is pure; it walks the
  sorted asset types applying `debtDischarge` (fsa.ts 273–278) and returns an
  `InsolvencyRecovery`.
- **Scheduler / Night caller:** none directly. Two call sites of
  `terminalSettlementPayout`:
  1. the read-only status tool (`finance.ts:1789`);
  2. `src/farmbench/season/attempt.ts:206` inside `terminalSettlementPosting`, invoked at
     `attempt.ts:636` once per attempt when `navBasis === 'forced'` (i.e.
     `score.outcome !== 'completed'`).
- **Persisted state & invariants:** recovery derives from `forcedLiquidationNav` buckets;
  no new state field is written by recovery. `terminalSettlementPayout` returns a
  `TerminalSettlement` with `settled`, `reason: 'SETTLED'|'LIQUIDATION_WINDOW_CLOSED'`,
  `liquidationTotalCents`, `deferredSaleClawbackCents`, `accruedLiabilitiesCents`,
  `liquidationWindowOpen`, `insolvency` (`scoring.ts:1682–1692`). NAV reconciliation
  invariants (`#computeDetailedNav`/`#reconcileNavBreakdown`) keep bucket sums whole.
- **Observation / alert:** read-only status tool; `forcedWindowDeadline` publishes the
  last lawful sale window but explicitly posts nothing (`scoring.ts:1825–1834`).
- **Ledger / NAV settlement:** `payoutCents = settled ?
  max(0, min(grossPayoutCents, residualAssetsCents)) : 0` (scoring.ts 1746–1748).
  `deferredSaleClawbackCents` and `accruedLiabilitiesCents` are subtracted from the
  forced-liquidation total (1742–1745). `lat.md/finance.md#Obligations, tax, and
  bankruptcy` (line 65) confirms `get_insolvency_status` publishes this forced-basis
  recovery/discharge/remaining-debt view.
- **Exact source symbols:** `fsa.ts#insolvencyRecovery` (257), `#isInsolvent` (189),
  `scoring.ts#terminalSettlementPayout` (1702), `#terminalNavAssessment`,
  `#forcedLiquidationNav`, `season/attempt.ts#terminalSettlementPosting` (197).
- **Evidence class:** source-verified; runtime **not re-probed**.

## Single-recovery proof (source-derived arithmetic)

Within one attempt `terminalSettlementPayout` is invoked exactly once by
`terminalSettlementPosting` (attempt.ts 636, gated `navBasis === 'forced'`); the read-only
tool recomputes the same pure function but never mutates state, so it cannot collect a
second recovery. `insolvencyRecovery` counts each asset type once via a sorted key walk
(fsa.ts 268–278) and `debtDischarge` never goes negative (237–241). This proves no
double-recovery arithmetic, but — per the prompt's evidence rules — it does **not**
prove that a dispatcher path posts the payout; no such agent tool exists (FSA-01).
