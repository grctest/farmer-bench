# 121 Findings and fixes (ranked)

All **source-verified**. FSA-01 is the prompt's still-open item, re-verified at its
current owner (with the §4 location correction noted).

## FSA-01 (Medium, technical; prompt still-open) — Settlement helpers have no executing provider tool
`insolvencyRecovery`, `liquidationPriority`, `debtDischarge` (`engine/fsa.ts`) and
`terminalSettlementPayout` (`engine/scoring.ts:1435` — not `obligations-night.ts` as
§4 states) are reachable only via advisory `get_insolvency_status` and the season
harness `terminalSettlementPosting` (`season/attempt.ts:155`). No registry tool lets
the agent run priority/recovery/discharge; the strategy is not agent-operable.
**Fix:** add a `settle_insolvency` tool in `tools/registry/finance.ts` (financeCredit/
finance entries) that, when `bankruptcyReason(state) !== null`, calls
`terminalSettlementPayout`, posts the payout once (see FSA-02), and returns
`{reason, liquidationOrder, recoveredCents, dischargedCents, remainingDebtCents,
payoutCents}`; while solvent it returns `NOT_INSOVENT` with the trigger counters.
**+ regression:** bankrupt fixture → tool settles once with the documented order and
amounts matching `get_insolvency_status`. **− regression:** solvent state → refused, no
posting; second call → already-settled code, ledger unchanged.

## FSA-02 (Medium, technical+economic) — Terminal posting never enters farm state/ledger
`terminalSettlementPosting` returns `ledgerEntries`/`cashAfterCents` for the manifest
(`attempt.ts:171`); `scoreFarmRun` and `stateHash` are computed from pre-posting state
(`attempt.ts:550,:579`), debt is never written down to `remainingDebtCents`, and no
once-marker exists. "One settlement survives replay with identical hashes" is therefore
untestable in-run: the payout is outside the hashed state by construction.
**Fix:** in the FSA-01 tool (and optionally mirror in the harness), post via
`postLedgerEntry` guarded by a persisted marker
(`terminal_settled:<yearIndex>:<reason>` in `programsState.funds`), set
`finance.debtCents`/term-loan balances to the discharged remainder, and include the
posting in state before scoring/hash in harness attempts.
**+ regression:** settle → ledger balanced, debt == remaining, replay of the same tool
call is a no-op with identical hash. **− regression:** settle twice / settle while
solvent → refused, no second posting, hash unchanged.

## FSA-03 (Low, technical) — `dischargedCents` semantics inverted vs label
`debtDischarge` (`fsa.ts:203`) sets `discharged = min(owed, recovered)` — debt *covered
by seized assets* — while the economically forgiven amount is `remaining`. Excess
recovery above debt is dropped from `recoveredCents` in `insolvencyRecovery`.
**Fix:** rename to `recoveredAppliedCents` (keeping a documented alias if needed) and
publish `forgivenCents = remainingDebtCents` explicitly in
`get_insolvency_status`/settlement result; document the surplus handling (already in
`terminalSettlementPayout` residual).
**+ regression:** debt 100, recoveries 150 → applied 100, forgiven 0, residual surplus
50 visible. **− regression:** debt 100, recoveries 30 → applied 30, forgiven 70
(remaining), field names unambiguous.

## FSA-04 (Low, technical) — Freeze surface contradicts itself
`availableTools()` returns `[]` when bankrupt (`dispatcher.ts:1768`) yet invoke permits
`get_*` and `reflect` (`invoke-guards.ts:18`). An agent is told it has no tools while
reads — including the insolvency readout it needs — still work; the prompt's "every
tool returns a bankruptcy code" is literally false.
**Fix:** make `availableTools` return the read-only terminal set (`get_*`, `reflect`)
when bankrupt, and align prompt/tool descriptions: mutating tools → `BANKRUPT`,
reads/reflect → allowed.
**+ regression:** bankrupt fixture → tool list contains `get_insolvency_status` only;
mutating call returns `BANKRUPT`. **− regression:** solvent tool list unchanged.
