# Stage 6 — Settlement

**Stage verdict:** Partially functional · **Technical:** Partially functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

Loss-adjusted yield, test weight/grade, cracked-grain report, lot quantity/value, fuel/wear/repair ledger and NAV; compare every sale outlet so cracked grain and header/rock consequences reach cash, not only observations.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `N/A — loss is applied through harvest/sale tools, not a settlement-only tool` | no dedicated registry entry | source-verified |
| Provider schema / fallback / aliases | `N/A` | no dedicated schema | source-verified |
| Dispatcher validation | `N/A` | no dedicated validation | source-verified |
| Handler | `harvest_field / sale handlers` | lot and sale post through handlers | source-verified |
| Engine mutation | `src/farmbench/engine/harvest.ts#combineLossFromSettings / #harvestToInventory; src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | loss/grade/quantity effects | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` | Night loss and wear pass | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/storage-state.ts#InventoryLotState` | crackedGrainPct/grade/value persisted | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | combine loss notices and lot state surfaced | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#computeNav / src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | grade-adjusted value into cash and NAV | source-verified |

## Positive path

The cracked/downgraded grade is persisted on the lot and settledLotPriceCents consumes it on sale, so tuning consequences can reach cash.

## Negative / guard path

V32-01 means the same loss is applied twice; V32-02 means a priced mismatch never reaches a lot.

## Exact citations

- `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`
- `src/farmbench/engine/machinery-system.ts#createMachinerySystem`
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`
- `src/farmbench/engine/scoring.ts#computeNav`

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| V32-01 | High | double-counted loss. |
