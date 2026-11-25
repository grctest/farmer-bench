# Stage 5 — Wet-grain risk

**Stage verdict:** Partially functional · **Technical:** Partially functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

advanceWetHoldingClocks, mycotoxinRiskIndex, siloHeatingRisk, bin prep/mixing and Night shrink through createMarketSystem; warnings precede loss, stored and staged lots differ, shrink posts once and a dried lot is not billed elevator drying again.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `N/A — risk is a Night effect, not a dedicated tool` | no wet-risk registry entry | source-verified |
| Provider schema / fallback / aliases | `N/A` | no dedicated schema | source-verified |
| Dispatcher validation | `N/A` | no dedicated validation | source-verified |
| Handler | `manage_storage bin_prep / store_grain handlers` | prep and mixing persist on structures/lots | source-verified |
| Engine mutation | `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks / #siloHeatingRisk / #storageCapacityAvailable; src/farmbench/engine/drying.ts#mycotoxinRiskIndex / #grainNightShrinkLoss` | wet clocks and shrink math | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/market-system.ts#createMarketSystem` | Night wet-holding and shrink sequence | source-verified |
| Persisted state / invariants | `src/farmbench/engine/bin-entry.ts#performBinEntry` | bin entry/mixing state persisted | source-verified |
| Observation | `src/farmbench/engine/observe-alerts.ts` | WET_HOLDING_LIMIT notice precedes loss | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | one-time shrink loss posting | source-verified |

## Positive path

A wet lot accrues holding hours and emits a WET_HOLDING_LIMIT notice before Night shrink reduces quantity/value once, with prep gating the rate.

## Negative / guard path

Night limit-order fills bypass moisture gates (V31-02); no runtime proof of one-time shrink across a season.

## Exact citations

- `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks`
- `src/farmbench/engine/market-system.ts#createMarketSystem`
- `src/farmbench/engine/drying.ts#grainNightShrinkLoss`
- `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk`

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| V31-02 | Medium | wet-lot sale parity gap. |
