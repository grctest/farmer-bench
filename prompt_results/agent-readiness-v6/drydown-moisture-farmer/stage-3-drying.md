# Stage 3 — Drying

**Stage verdict:** Not functional · **Technical:** Not functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

manage_storage (M/A/E, estimate/dry/dry_batch) and store_grain (M/A/E): batch capacity, accepted/overflow bushels, target moisture, fuel/cost, heat damage, grade and ledger; caller arguments must not fabricate cheaper or larger drying, partial results must not be reported as full success, and retries must not double-charge.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/storage.ts#manage_storage / #store_grain — storage, M/A/E` | one entry each | source-verified |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.json#manage_storage` | rateCentsPerBu/capacityBuPerHour/availableHours/fuelLitresPerBu/dryingTempC admitted | source-verified |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | generated validation admits caller economics | source-verified |
| Handler | `src/farmbench/tools/registry/storage.ts#manage_storage` | resolveDryer takes caller values without a dryer seam | source-verified |
| Engine mutation | `src/farmbench/engine/drying.ts#planDryerBatch / #dryGrainLot / #estimateDrying` | capacity-limited shrink, heat damage and cost math | source-verified |
| Scheduler / Night caller | `N/A — drying is synchronous` | no work order or Night caller | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/storage-state.ts#InventoryLotState` | dried quantity/moisture/grade and dryingFeePaidCents persisted | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | lot state surfaced | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | storage debit / cash credit from caller rate only; no fuel posting | source-verified |

## Positive path

A capacity-limited dry reports acceptedBushels/overflowBushels and prices shrink and heat damage from the lot's persisted moisture.

## Negative / guard path

Any caller can pass rateCentsPerBu:0, an oversized capacityBuPerHour and unlimited availableHours to dry more bushels for no cash; resolved fuel is never charged (V31-01).

## Exact citations

- `src/farmbench/tools/registry/storage.ts#resolveDryer`
- `src/farmbench/engine/drying.ts#planDryerBatch`
- `src/farmbench/engine/drying.ts#dryGrainLot`
- `src/farmbench/engine/drying.ts#dryerBatchFuelGallons`

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| V31-01 | High | caller-controlled cost/capacity and uncharged fuel. |
