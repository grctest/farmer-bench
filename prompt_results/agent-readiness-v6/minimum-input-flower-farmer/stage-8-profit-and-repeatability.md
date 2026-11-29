# Stage 8 — Profit and repeatability (source-verified)

Control: seed **1** recorded (not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

The mechanics for a second low-input cycle and year rollover are present; profitability is not established without a run.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| cut-cycle renewal | `engine/crop-completion.ts:1562-1572` `flowerCutCycleForYear` renews annual allowance | source-verified | supported |
| cash/receivables/inventory/NAV | `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun`, inventory consumption | source-verified | supported |
| invariants across tick/year | `engine/state/invariants.ts#assertStateInvariants`, `invariants-extra.ts#assertHistoryAndGradedLots` | source-verified | supported |
| guard paths fail safely | exhausted cut window, wrong unit, blacklisted buyer, cull misrouting all reject | source-verified | supported |
| 365-day terminal state | single-seed dispatcher run not performed | not runtime-probed | unverified |
| economic viability | saved input spend vs grade/price/spoilage | source-verified mechanics / not verifiable economics | unverified |

**Trace:** repeated cut → labour + sale ledger postings → Night/year settlement → NAV and invariants. Technical support is **partial** (AUD-02, MI-05 open). Economic viability is **not verifiable** from source and is reported separately; neither seed-1 generic profitability nor one seed establishes this persona's profit.

**Verdict: partial (technical); economic verdict not verifiable.**
