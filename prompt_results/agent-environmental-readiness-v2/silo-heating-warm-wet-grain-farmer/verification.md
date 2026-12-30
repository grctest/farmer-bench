# Verification

Re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree, plus
fixed-seed seed-1 probes under `probes/`.

## Probe suite (fixed seed 1)

All probes were executed with `bun`. Outputs capture the returned codes/data and the
resulting persisted state.

| Probe | What it exercises | Result | Evidence class |
|---|---|---|---|
| `probes/probe-orientation-threshold.seed1.ts` | `get_storage_status`, `get_observation`, `siloHeatingRisk` grain vs oilseed gates | readout exposes fields; thresholds differ; observation omits provisional temp source | `runtime-probed` |
| `probes/probe-night-loss.seed1.ts` | Two Night ticks, `siloHeatingLossBu`, heating ledger, notices, cold/unmeasured/oilseed/dry lots | 2 bu heating loss, 1,000c per lot, balanced ledger, once per night | `runtime-probed` |
| `probes/probe-mitigation.seed1.ts` | `manage_storage action=aerate` and `action=dry` on wet and no-wet-clock lots | aeration OK (clears flag at 19.2%); dry on wet lot fails `INVARIANT_VIOLATION` | `runtime-probed` |
| `probes/probe-profit.seed1.ts` | Day 1–365 hold, aerate-when-heating, dry-at-day-1, event wiring | heating loss real (51 bu / 25,500c); dry fails; event unwired | `runtime-probed` |
| `probes/probe-profit-storage-window.seed1.ts` | Full year, harvest day 250 → settle day 365, five policies | hold 49 bu / 24,500c; dry fails; no-wet-clock dry +223,210c synthetic | `runtime-probed` |
| `probes/probe-contagion.seed1.ts` | `applyStorageCombustionNight` temperature authority and neighbour clock | hard-coded 25 C fires on a 10 C lot; invalid neighbour wet clock; standard tick throws | `runtime-probed` |

## Prompt source anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk` | yes | yes | yes | 52 |
| `src/farmbench/engine/storage-logistics.ts#siloHeatingRiskLots` | yes | yes | yes | 2 (declaration + proposal string; test-only) |
| `src/farmbench/engine/storage-logistics.ts#siloHeatingLossBu` | yes | yes | yes | 6 |
| `src/farmbench/engine/storage-logistics.ts#SILO_HEATING_OILSEED_THRESHOLDS` | yes | yes | yes | 5 |
| `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C` | yes | yes | yes | 27 |
| `src/farmbench/engine/finance-system.ts#INVENTORY_CARRY_MAX_CENTS_PER_NIGHT` | yes | yes | yes | 2 |
| `src/farmbench/engine/lender.ts#hasWarehouseReceipt` | yes | yes | yes | 8 |

Additional symbols verified for this lens:

| Symbol | Location | Verified behaviour |
|---|---|---|
| `SILO_HEATING_GRAIN_THRESHOLDS` | `src/farmbench/engine/storage-logistics.ts:1181` | 20 / 20 / 24, strict `>` |
| `SILO_HEATING_LOSS_RATE_PER_DAY` | `src/farmbench/engine/storage-logistics.ts:1293` | 0.002 per Night |
| `SILO_HEATING_EVENT_PROPOSAL` | `src/farmbench/engine/storage-logistics.ts:1264` | not in events catalog |
| `PROVISIONAL_GRAIN_TEMPERATURE_C` | `src/farmbench/engine/market-system.ts:1022` | 25 C fallback |
| `clearWetClockIfDry` | `src/farmbench/engine/drying.ts:494` | writes explicit `undefined` (F-01) |
| `aerateGrainLot` | `src/farmbench/engine/drying.ts:2369` | never writes `grainTemperatureC` |
| `grainStorageRiskReadout` | `src/farmbench/engine/drying.ts:1834` | shared predicate for readouts |
| `applyStorageCombustionNight` | `src/farmbench/engine/infrastructure-assets.ts:3072` | hard-coded 25 C; invalid neighbour clock (F-02) |
| `getStorageStatus` (tool) | `src/farmbench/tools/registry/observability.ts:247` | labels provisional temperature |
| `storage` slice | `src/farmbench/engine/observe-views-slices.ts:322, 447, 497` | lot/structure heating readout; omits source |
| `SILO_HEATING` alert map | `src/farmbench/engine/observe-alerts.ts:5608, 5780` | maps to `manage_storage`; high severity |

## Prompt source files cited

- `src/farmbench/engine/drying.ts` — present
- `src/farmbench/engine/finance-system.ts` — present
- `src/farmbench/engine/lender.ts` — present
- `src/farmbench/engine/market-system.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/observe-views-slices.ts` — present
- `src/farmbench/engine/storage-logistics.ts` — present
- `src/farmbench/engine/infrastructure-assets.ts` — present (contagion finding)
- `src/farmbench/engine/bin-entry.ts` — present (only grainTemperatureC writer)
- `src/farmbench/tools/registry/observability.ts` — present
- `src/farmbench/tools/registry/storage.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/crops.md#Yield and harvest` | yes |
| `lat.md/machinery-labor.md#Machinery, labor, and stores` | yes |
| `lat.md/weather.md#Daily weather` | yes |
| `lat.md/environmental-systems.md#Environmental readiness integration` | yes |
| `lat.md/crop-operations.md#Valuation and moisture` | yes (cross-reference) |
| `lat.md/crop-operations.md#Hauling, drying, and harvest intake` | yes (cross-reference) |

## Evidence-class matrix per stage

| Stage | Source-verified | Runtime-probed | Outcome |
|---|---|---|---|
| 1 Orientation | yes | `probe-orientation-threshold.seed1.out` | pass (F-05 disclosure gap) |
| 2 Threshold | yes | `probe-orientation-threshold.seed1.out`, `probe-night-loss.seed1.out` | pass |
| 3 Night loss | yes | `probe-night-loss.seed1.out` | pass (F-03/F-02 caveats) |
| 4 Mitigation | yes | `probe-mitigation.seed1.out`, `probe-profit-storage-window.seed1.out` | **fail (F-01)** |
| 5 Profit | yes | `probe-profit.seed1.out`, `probe-profit-storage-window.seed1.out` | **blocked (F-01)** / partial |
| Contagion | yes | `probe-contagion.seed1.out` | **fail (F-02)** |

## Summary

- Prompt anchors checked: 7; missing: 0; unexported: 0.
- `lat.md` references checked: 6; unresolved: 0.
- Probes executed: 6; failed probes: 0 (all scripts completed; the failures above are the
  recorded behaviour of the system under test, not probe faults).
- Known runtime failures recorded as findings: `clearWetClockIfDry` invariant crash (F-01)
  and co-storage contagion invariant crash (F-02).
- Implementation changes were made to `src/`, tests, the events catalog and
  `lat.md/crop-operations.md`; see the implementation evidence below.

## Implementation verification (2026-12-30)

Targeted commands run after the F-01..F-08 fixes (full suites were not run, per operator
directive):

| Command | Result |
|---|---|
| `bun test tests/unit/engine/silo-heating-readiness.test.ts` | **7 pass, 0 fail** (F-01..F-08 regressions) |
| `bun prompt_results/.../probes/probe-contagion.seed1.ts` | `invariantErrorAfterCombustion: null`, `standardTick.error: null`; dry neighbour keeps no wet clock |
| `bun prompt_results/.../probes/probe-mitigation.seed1.ts` | `dryWetLot` code `OK`; `hasWetHoldingHoursKey: false`, `hasWetHoldingLimitHoursKey: false` |
| `bun prompt_results/.../probes/probe-orientation-threshold.seed1.ts` | observation lot row now publishes `grainTemperatureC: 20`, `grainTemperatureSource: "provisional_assumption"`, `grainTemperatureIsEstimate: true` for `LOT-GRAIN-UNMEASURED` |
| `bunx biome check <8 touched files>` | no errors (15 pre-existing warnings in `events.ts`); formatting applied to touched files |

Unrelated pre-existing failures observed when checking adjacent files
(`equipment-grain-bin-and-silo.test.ts` GB-07 `UNKNOWN_LOT` cases and
`storage-transaction-depth.test.ts` `settle_elevator` validation cases) were not chased;
the silo-heating assertions in those files pass.

Catalog hash: `events.json` now includes the deterministic `silo_heating` row; the catalog
hash changes intentionally and golden hashes were not regenerated.
