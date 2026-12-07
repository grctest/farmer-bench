# Findings and fixes

Setup for all evidence: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime not re-probed.

Counts: Critical 0, High 1, Medium 1, Low 2.

---

## FSA-02 (High) - terminal settlement is computed but never posted

- Evidence class: source-verified.
- File/symbol: `src/farmbench/season/attempt.ts#terminalSettlementPosting` (155-187), called at 554, written to manifest at 572.
- Why: the function name and comment say it "posts" a terminal settlement, and it builds `cash` debit / `capital_gains` credit ledger entries plus `cashAfterCents`. Nothing ever applies `ledgerEntries` to the run state or ledger, and `cashAfterCents` is not written back. `grep terminalSettlement` finds only this definition and the read-only `get_insolvency_status` caller. So the "Settled and durable - one terminal cash settlement posts and survives replay" gate is not met: the settlement is a manifest artifact, not a farm-state mutation.
- Exact fix: in the season attempt after scoring, when `terminalSettlement` is defined and `settlement.settled`, apply its entries once to `session.run.state` via `postLedgerEntry` and update `state.finance.cashCents = accountBalanceCents(ledger,'cash')`, then persist the resulting state hash in the manifest. Alternatively, if reporting-only is intended, rename to `terminalSettlementSummary` and document that no cash posts, and make the stage gate explicit.
- Positive regression: a forced-basis bankrupt attempt whose payout > 0 shows `manifest.terminalSettlement.ledgerEntries` reflected in the persisted terminal ledger and `cashAfterCents === terminal cash`; the nav basis remains forced.
- Negative regression: replaying the same attempt cannot post the settlement twice (idempotent by attempt id), and a holding-basis attempt still returns `undefined` with an unchanged ledger.

---

## FSA-03 (Medium) - debt discharge is analytic only

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/fsa.ts#debtDischarge` (229), consumed at `fsa.ts:277`.
- Why: `debtDischarge` returns a value; it never reduces `state.finance.debtCents` or records a discharged amount. After bankruptcy the state still carries the pre-discharge debt, so any later `get_*` readout of debt/NAV is inconsistent with the reported discharge. The "Discharge - clears eligible debt once" gate is only met arithmetically.
- Exact fix: persist a terminal settlement record on `FarmState` (e.g. `finance.terminalDischargeCents`, `finance.terminalSettled`) written once by the settlement path, with an invariant that it is monotonic and never exceeds the pre-settlement debt.
- Positive regression: after terminal settlement, `finance.debtCents` minus recorded discharge equals `remainingDebtCents` from `insolvencyRecovery`.
- Negative regression: a second settlement call does not increase discharge or reduce debt again.

---

## FSA-01 (Low) - stale reference to `terminalSettlementPayout` owner

- Evidence class: source-verified.
- File/symbol: prompt/audit reference `src/farmbench/engine/finance/obligations-night.ts#terminalSettlementPayout`; actual owner `src/farmbench/engine/scoring.ts#terminalSettlementPayout` (1430).
- Why: the symbol moved; the cited file does not define it. Dated line references are leads only.
- Exact fix: update the reference in prompts and lat documentation to `src/farmbench/engine/scoring.ts#terminalSettlementPayout`; add a code ref if the section still discusses it.
- Positive regression: `lat check` resolves the source link to the current owner.
- Negative regression: a search for the symbol in `obligations-night.ts` returns nothing after the doc fix, and `lat check` still passes.

Note: the previously open claim that the four helpers have no provider-visible tool is **not reproduced**. `get_insolvency_status` (`src/farmbench/tools/registry/finance.ts:1502`) is provider-visible and exposes `liquidationOrder`, `recoveredCents`, `dischargedCents`, `remainingDebtCents` and `payoutCents`. The remaining gap is that it is read-only and cannot execute settlement, which is captured under FSA-02/FSA-03.

---

## FSA-04 (Low) - insolvency readout swallows settlement errors

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/finance.ts:1511-1520`.
- Why: `terminalSettlementPayout` is wrapped in `try { ... } catch { settlement = undefined; }`. On error the tool returns `recoveredCents: 0`, `remainingDebtCents: 0` with `code: 'OK'`, which is indistinguishable from a genuinely zero recovery. NAV also falls back to raw cash.
- Exact fix: return a specific non-OK code (e.g. `SETTLEMENT_UNAVAILABLE`) with the error message, or omit the derived fields instead of coercing them to zero.
- Positive regression: a state that makes settlement throw yields a non-OK code and does not report zero debt.
- Negative regression: a normal solvent state still returns `code: 'OK'` with advisory zeros.
