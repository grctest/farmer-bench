# Stage 8 — Profit and payback (source-verified)

Control: seed **1** recorded (not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

Capital/energy/irrigation/pollination/labor/cooling costs and premium revenue all post through the same ledger; payback is not claimed without a run.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| cost posting | `engine/ledger.ts#postLedgerEntry` (structure capital, energy, water/fert, cut labour, payroll) | source-verified | supported |
| revenue posting | `settledLotPriceCents`, `settleDueCollections`, `flowerEnterpriseBudget` | source-verified | supported |
| NAV / scoring | `engine/scoring.ts#scoreFarmRun`, `state/nav.ts#detailedNavSync`, `infrastructureAssetNavValueCents` | source-verified | supported |
| invariants / year rollover | `assertGreenhouseState`, `assertExpansionState`, `assertHistoryAndGradedLots` | source-verified | supported |
| second protected cycle | transplant batch renewal + cut-cycle renewal paths exist | source-verified | supported |
| payback / 365-day terminal state | no fixed-seed run performed | not runtime-probed | unverified |

**Trace:** repeated cycle → ledger + NAV → Night/year settlement → invariants. Technical support **partial** (AUD-02 open). Economic payback **not verifiable** from source and reported separately.

**Verdict: partial (technical); economic verdict not verifiable.**

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `CROP_POLLINATION`, `requiredHivesPerAcre`, `canonicalPollinationFactor`, `bloomSprayHiveRisk`, `contractBloomSpray`. Historical stage analysis above is retained.
