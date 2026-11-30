# Stage 7 — Profit allocation (source-verified)

Control: seed **1** recorded (not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

Per-enterprise margin is observable, but the balance-sheet NAV does not separate the two enterprises.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| flower margin view | `engine/flower-enterprise.ts#flowerEnterpriseBudget` (`:72`), `flowerEnterpriseObservation` (`:138`) | source-verified | supported |
| oilseed cash/receivable | `settledLotPriceCents`, `settleDueCollections`, `postLedgerEntry` | source-verified | supported |
| NAV / scoring | `engine/scoring.ts#scoreFarmRun`, `state/nav.ts#detailedNavSync` | source-verified | **MX-07 (open)** |
| invariants | `invariants.ts#assertStateInvariants`, `invariants-extra.ts#assertHistoryAndGradedLots` | source-verified | supported |

**Trace:** both enterprises post to the shared ledger; `flowerEnterpriseBudget` aggregates flower revenue, labour and cooler cost by crop as an observation view. NAV assembly values both lots through the single generic `inventory` bucket, so profit allocation is not independently reportable from source (MX-07).

**Verdict: partial — MX-07 (Low).** Fix and regression scenarios in `findings-and-fixes.md`. Economics not verifiable from source.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `varietiesForCrop`, `FL-${order.id}` lot prefix, `L-${order.id}`, `flower_cull`, `oil_crush`, `isFlowerLot`. Historical stage analysis above is retained.
