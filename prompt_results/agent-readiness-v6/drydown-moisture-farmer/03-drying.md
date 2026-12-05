# Stage 3 — Drying

**Gate verdict: partial.** Capacity, partial-fill disclosure, dry-matter conservation and ledger settlement are live and source-verified. Dryer fuel is never metered down (and is free in the standard opening, which has no dryer), the dry-bean 35 °C ceiling is not enforced on this path, and a broken dryer has no reachable repair tool.

Run parameters: no run executed; ruleset single mode `realism_v1`; opening `standard`; horizon 365 days.

| Trace element | Evidence | Class |
|---|---|---|
| Public tool/action | `manage_storage` action `estimate`/`dry`/`dry_batch` (`src/farmbench/tools/registry/storage.ts:1750-1801`); `store_grain` (`:1803`) | source-verified |
| Registration/availability | `storage` domain, phase `M/A/E`, order 25/26; dry-run wrapped (`DRY_RUN_DOMAINS` includes `storage`, `input-schema-fallbacks.ts:310-322`) | source-verified |
| Handler | `dryBatch` (`storage.ts:733`); `estimateStorage` (`:1527`); `store_grain` handler (`:1812`) | source-verified |
| Capacity plan | `planDryerBatch` (`drying.ts:713`) caps hours at `MAX_DRYER_BUSHELS_PER_CALL / capacity` (`:742-749`); `MAX_DRYER_BUSHELS_PER_CALL = 500 × 10` (`drying.ts:64`) | source-verified |
| Throughput authority | `resolveDryer` reads only persisted dryer state or `PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR` (`storage.ts:370-382`); caller `capacityBuPerHour`/`fuelLitresPerBu`/`rateCentsPerBu`/`dryingTempC`/`exposureHours` are echoed in `ignoredArgs` (`storage.ts:806-812`) | source-verified |
| Dry matter | `estimateDrying` conserves dry matter: `output = qty × (100 − moisture)/(100 − target)` (`drying.ts:161-163`); `dryGrainLot` re-prices at the lot unit price (`drying.ts:478-499`) | source-verified |
| Partial capacity | Overflow path dries only accepted bushels, merges overflow at original moisture and returns `CAPACITY_EXCEEDED` with `acceptedBu`/`overflowBu` (`storage.ts:1012-1163`) | source-verified |
| Heat damage | `dryingHeatShare`/`effectiveDryingAirTempC` (`drying.ts:1494`, `:1509`); dry-bean 35 °C ceiling `maxDryingAirTempCForCrop` (`:1482`) | source-verified |
| Fuel cost | `dryerBatchFuelGallons` (`drying.ts:651`) priced through `fuelDeliveryCostCents` (`storage.ts:388-391`) and posted `fuel_expense`/`cash` (`storage.ts:966-973`) | source-verified |
| Fuel tank | `fuelGallonsAvailable` is only compared (`storage.ts:923-937`, `:1026-1040`); the returned state never writes `state.dryer`, so the tank never decreases | source-verified |
| Broker recovery | `DRYER_BROKEN` names `enablingTool: 'repair_dryer'` (`storage.ts:797`); no `repair_dryer` tool is registered (grep finds only this literal); `serviceDryer` (`infrastructure-assets.ts:2514`) and `dryerServiceAdjustedBatch` (`:2399`) have no callers | source-verified |
| Persisted state | Lot quantity, moisture, grade, `dryingFeePaidCents`, `heatDamageShare`/`heatDamageApplied` (`drying.ts:480-498`; `storage.ts:896-921`) | source-verified |
| Night caller | Dryer controller automation `autoGrainDrying` (`automation-effects.ts:425-563`) uses the same plan/fuel authorities and also never debits the tank | source-verified |
| Observation | `get_storage_status` moisture/wet clock/risk readout (`observability.ts:226`); `DRYING_ACTIVE` notice in `createMarketSystem` (`market-system.ts:658-672`) | source-verified |
| Ledger/NAV | `storage` debit and cash credit for drying, `fuel_expense` debit for fuel (`storage.ts:951-985`); dryer asset resale basis `dryerResaleValueCents` (`machinery.ts:1935`) | source-verified |
| Invariants | `assertStateInvariants` (`engine/state/invariants.ts:118`) guards whole-bushel inventory and ledger balance | source-verified |
| Gate verdict | Partial | source-verified |

## Findings in this stage

- **V31-06 (Medium)**: the persisted dryer fuel tank is a static cap, never consumed (`storage.ts:923-1040`, `automation-effects.ts:501-514`), and the `NO_DRYER_FUEL` enabling tool is `refuel_generator` (`storage.ts:934,1037`) which refuels generator power (`tools/registry/infrastructure.ts:666-734`), not the dryer. The standard opening has no dryer at all (no `dryer:` writer anywhere in `src/`), so `fuelCostCents` is always 0 in a normal run (`storage.ts:938-939`) while `fuelGallons` and `fuelRateSource: 'calibrated_drying_band'` are still reported; `dryerAuctionSettlement`/`withDryerDisposed` also have no caller.
- **V31-07 (Medium)**: `DRYER_BROKEN` points at unregistered `repair_dryer` (`storage.ts:797`) while the real paid recovery `serviceDryer` (`infrastructure-assets.ts:2514`, 15,000c) is helper-only.
- **V31-10 (Medium)**: the dry-bean 35 °C drying-air ceiling is not enforced on the `manage_storage dry_batch` path. `dryBatch` calls `planDryerBatch` without crop options (`storage.ts:838-844`) and prices heat with the generic 60 °C `heatDamageShare` via `dryingHeatShare` (`tools/registry/infrastructure.ts:94-104`), and it reports `maxDryingAirTempC: MAX_DRYING_AIR_TEMP_C` (60) even for dry beans (`storage.ts:999,1152`). `cropHeatDamageShare`/`maxDryingAirTempCForCrop` (`drying.ts:1482,1530`) are live only when a caller supplies `cropId`.
- **V31-09 (Low)**: source/test drift on the drying ceiling. `MAX_DRYING_AIR_TEMP_C` is 60 (`drying.ts:1467`) and `effectiveDryingAirTempC(undefined)` returns 60 (`:1494-1501`), while `tests/unit/entity-readiness/crops-dry-bean.test.ts:143,187` assert 35; the same test (`:142-166`) expects dry-bean heat damage at a 40 °C effective air temperature, which the generic-ceiling path cannot produce (V31-10). Not executed here (no tests run).
- **V31-04 (Low, re-framed)**: `targetMoisturePct` and `availableHours` are read by `dryBatch` (`storage.ts:802-820`) and typed in `TYPED_TOOL_ARGS` (`input-schema-fallbacks.ts:1386-1388`), but are absent from `COMMON_TOOL_ARG_KEYS` (`:771-929`), so they reach the provider schema only through the minified per-tool table. They **are** present in the committed provider schema (`docs/reference/tools/storage.json:91,1319`, committed-artifact), so the historical claim that validation rejects them is **not reproduced**; the remaining exposure is that no shared vocabulary guarantees them and the schema-parity test asserts only `bushels` (`tests/unit/tool-schema-parity.test.ts:69`).
