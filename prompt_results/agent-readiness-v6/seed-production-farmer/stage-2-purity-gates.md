# Stage 2 — Purity gates (source-verified)

Control: seed **1** recorded (not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

Isolation and refuge requirements gate a seed lot and downgrade/block a breach.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| isolation / refuge constants | `engine/specialty-contracts.ts#IP_ISOLATION_REQUIRED_M`, `REFUGE_REQUIRED_PCT` | source-verified | supported |
| purity gate wiring | specialty contract settlement path (`markets-specialty.ts`) | source-verified | supported |
| failed-lot pricing | identity-preserved settlement (`specialty-contracts.ts:323`, wired `markets-specialty.ts:1380`) | source-verified | supported |
| invariant | `invariants-extra.ts#assertHistoryAndGradedLots` | source-verified | supported |

**Trace:** sign/sample/settle → isolation/refuge evidence gates → state-derived premium/failed-lot price → ledger → observation of obligations. Breaches downgrade or block the lot through the same specialty path.

**Verdict: supported (no open finding).** Economics not verifiable from source.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `isApprovedSeedSku`, `seedSkuGateMet`, `SAVED_TRAIT_SEED_FINE_CENTS`, `postStewardshipFine`, `plantingBlocked`. Historical stage analysis above is retained.
