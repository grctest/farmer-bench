# Stage 5 — Profit and recurrence (source-verified)

Control: seed **1** recorded (not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

Seed-lot revenue settles through the specialty path and survives a second seed year; NAV lacks a dedicated seed line.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| specialty settlement | `settledLotPriceCents`, `identityPreservedSettlementCents` (`specialty-contracts.ts:323`), `settleDueCollections` | source-verified | supported |
| no grain default | flower/seed lots use specialty gate, not spot grain | source-verified | supported |
| second seed year / invariants | cut-cycle/history renewal, `assertHistoryAndGradedLots` | source-verified | supported |
| seed NAV line | none — generic `inventory` bucket | source-verified | **SP-02 (open)** |
| 365-day terminal state | no fixed-seed run performed | not runtime-probed | unverified |

**Trace:** seed lot → specialty settlement → receivable/ledger → NAV generic inventory → Night/year invariants. Technical support **partial** (SP-01/02/03 open). Economic viability **not verifiable** from source and reported separately.

**Verdict: partial (technical); economic verdict not verifiable.**

## Renewal (current source)

Renewed 2026-11-30: SP-02 open — no certified-seed NAV line; economics not verifiable. Current symbols: `isApprovedSeedSku`, `seedSkuGateMet`, `SAVED_TRAIT_SEED_FINE_CENTS`, `postStewardshipFine`, `plantingBlocked`. Historical stage analysis above is retained.
