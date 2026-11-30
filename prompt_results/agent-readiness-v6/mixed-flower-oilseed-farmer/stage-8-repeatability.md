# Stage 8 — Repeatability (source-verified)

Control: seed **1** recorded (not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

A flower cutting cycle and an oilseed harvest cycle can both repeat and cross a year boundary under invariants.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| flower cycle renewal | `crop-completion.ts:1562-1572` `flowerCutCycleForYear` | source-verified | supported |
| oilseed replant/history | `field-history.ts#withFieldHistory`, rotation gates | source-verified | supported |
| year-boundary settlement | `engine/ledger.ts#postLedgerEntry`, Night/year settlement | source-verified | supported |
| invariants | `assertStateInvariants`, `assertHistoryAndGradedLots` | source-verified | supported |
| 365-day terminal state | no fixed-seed run performed | not runtime-probed | unverified |

**Trace:** repeated cycles → shared ledger/NAV → Night/year rollover → invariants. Technical support **partial** (AUD-02, MX-07 open). Economic viability **not verifiable** from source and reported separately; no seed proves two-enterprise profitability.

**Verdict: partial (technical); economic verdict not verifiable.**

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `varietiesForCrop`, `FL-${order.id}` lot prefix, `L-${order.id}`, `flower_cull`, `oil_crush`, `isFlowerLot`. Historical stage analysis above is retained.
