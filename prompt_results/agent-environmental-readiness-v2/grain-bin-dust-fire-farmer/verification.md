# Verification

Re-verified on 2026-12-28 against the current `src/` and `lat.md/` tree, plus five fixed-seed
dispatcher probes (seed 1). Nothing in `src/`, tests, catalogs, configuration or `lat.md/`
was modified by this audit.

## Source symbol anchors

Every anchor cited in the stage documents was checked for file presence, declaration and
identifier occurrences across `src/` (`rg -o "\bSYMBOL\b" src --glob '*.ts'`).

| Anchor | Present | Exported/visible | Occurrences in `src/` |
|---|---|---|---|
| `src/farmbench/engine/bin-entry.ts#binDustFireRisk` | yes | exported | 8 |
| `src/farmbench/engine/bin-entry.ts#recordBinEntry` | yes | exported | 2 |
| `src/farmbench/engine/bin-entry.ts#performBinEntry` | yes | exported | 5 |
| `src/farmbench/engine/bin-entry.ts#BIN_DUST_FIRE_LOSS_THRESHOLD` | yes | exported | 4 |
| `src/farmbench/engine/bin-entry.ts#BIN_DUST_FIRE_LOSS_SHARE` | yes | exported | 2 |
| `src/farmbench/engine/bin-entry.ts#resolveBinEntrySafety` | yes | exported | 7 |
| `src/farmbench/engine/bin-entry.ts#binSafetyStatus` | yes | exported | 3 |
| `src/farmbench/engine/drying.ts#binEntryAllowed` | yes | exported | 10 |
| `src/farmbench/engine/drying.ts#mycotoxinRiskIndex` | yes | exported | 51 |
| `src/farmbench/engine/drying.ts#mycotoxinRiskContextForLot` | yes | exported | 9 |
| `src/farmbench/engine/drying.ts#wetBinSpoilageBu` | yes | exported | 6 |
| `src/farmbench/engine/drying.ts#clearWetClockIfDry` | yes | exported | 6 |
| `src/farmbench/engine/drying.ts#wetHoldingClockAtHarvest` | yes | exported | 6 |
| `src/farmbench/engine/drying.ts#withWetHoldingClockAtHarvest` | yes | exported | 3 |
| `src/farmbench/engine/drying.ts#effectiveGradeForLot` | yes | exported | 15 |
| `src/farmbench/engine/drying.ts#SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` | yes | exported | 16 |
| `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C` | yes | exported | 17 |
| `src/farmbench/engine/infrastructure-assets.ts#storageDustStatus` | yes | exported | 7 |
| `src/farmbench/engine/infrastructure-assets.ts#storageDustLoadPct` | yes | exported | 2 |
| `src/farmbench/engine/infrastructure-assets.ts#authorizeStorageEntry` | yes | exported | 4 |
| `src/farmbench/engine/infrastructure-assets.ts#applyStorageExplosion` | yes | exported | 2 |
| `src/farmbench/engine/infrastructure-assets.ts#cleanStorageStructure` | yes | exported | 4 |
| `src/farmbench/engine/infrastructure-assets.ts#STORAGE_ENTRY_REFUSED_CODE` | yes | exported | 5 |
| `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` | yes | exported | 34 |
| `src/farmbench/engine/grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS` | yes | exported | (same binding) |
| `src/farmbench/engine/crop-quality.ts#settlementGradeCapForLot` | yes | exported | 3 |
| `src/farmbench/engine/market-system.ts#advanceWetHoldingClocks` | yes | imported at use | 3 |
| `src/farmbench/engine/market-system.ts#ageStoredGrainGradesNight` | yes | exported | 2 |
| `src/farmbench/engine/observe-views.ts` (binDustRisk block, line 4214) | yes | internal | n/a |
| `src/farmbench/engine/observe-views.ts` (projectInfrastructureView) | yes | internal | 3 |
| `src/farmbench/engine/crop-completion-harvest.ts` (withWetHoldingClockAtHarvest import/call) | yes | imported | 3 |
| `src/farmbench/tools/registry/infrastructure.ts#resolveBinEntryInput` | yes | exported | 5 |
| `src/farmbench/tools/registry/infrastructure.ts` (get_bin_safety_status, line 539) | yes | tool registry | 3 |
| `src/farmbench/tools/registry/storage.ts#enterBin` | yes | internal handler | 2 |
| `src/farmbench/tools/registry/storage.ts#dryBatch` | yes | internal handler | 5 |
| `src/farmbench/tools/registry/storage.ts#aerateStorage` | yes | internal handler | 2 |
| `src/farmbench/tools/registry/operations.ts` (bin_entry, line 727) | yes | tool registry | 4 |
| `src/farmbench/tools/registry/observability.ts` (get_storage_status) | yes | tool registry | 5 |
| `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES` | yes | exported | 3 |

### Unregistered-code check

`rg STORAGE_ENTRY_REFUSED src/farmbench/tools/tool-codes.ts` returns no match (exit 1), while
`src/farmbench/runner/dispatcher.ts:1615` rejects any `isKnownToolCode` miss as a harness
error. This is the root of F-02 and was reproduced in `probes/probe-entry-gating.seed1.out`.

### Witness files added since the previous baseline

- `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C` — present, exported, 17 occurrences.
- `src/farmbench/engine/finance-system.ts#INVENTORY_CARRY_RATE_PER_DAY` — present in current
  source.
- `src/farmbench/engine/lender.ts#warehouseReceiptKey` — present in current source.

## Original prompt anchors

The five anchors named in section 4 of the prompt all resolve and have live callers:

| Prompt anchor | Present | Occurrences |
|---|---|---|
| `src/farmbench/engine/bin-entry.ts#` (`binDustFireRisk`, `recordBinEntry`) | yes | 8 / 2 |
| `src/farmbench/engine/bin-entry.ts#` (`BIN_DUST_FIRE_LOSS_THRESHOLD`, `BIN_DUST_FIRE_LOSS_SHARE`) | yes | 4 / 2 |
| `src/farmbench/engine/drying.ts#` (`mycotoxinRiskIndex`, `wetBinSpoilageBu`) | yes | 51 / 6 |
| `src/farmbench/engine/drying.ts#binEntryAllowed` | yes | 10 |
| `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` | yes | 34 / schemas carry `manage_storage` and `bin_entry` keys |

`input-schema-fallbacks.json` includes `manage_storage` keys (`action`, `lotId`, `structureId`,
`oxygenPct`, `harnessUsed`, `standbyObserver`, `crustedGrain`, `targetMoisturePct`, `airflowHours`)
and `bin_entry` keys (`action`, `lotId`, `oxygenPct`, `harnessUsed`, `standbyObserver`,
`crustedGrain`), so both entry surfaces have enabling schemas.

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/environmental-systems.md` (`Worker safety`) | yes |
| `lat.md/crops.md` (`Harvest grading and settlement`, `Engine-authoritative settlement`) | yes |
| `lat.md/compliance-trade.md` (`Storage pests`, `Food safety`, `Specialty contracts`) | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-catalog.md` (`Markets, specialty channels, market channels, storage, logistics`) | yes |

## Probe verification

All probes ran under Bun 1.5.0 with no live model provider, exit code 0, and wrote their
JSON output beside the script:

| Probe | Seed | Result summary | Output |
|---|---|---|---|
| `probes/probe-orientation-risk.seed1.ts` | 1 | Risk 0/0/0/44.16/100 across the five lots; observation dust risk 6.84/27.38 (air temp) vs tool 44.16/100 | `probe-orientation-risk.seed1.out` |
| `probes/probe-entry-gating.seed1.ts` | 1 | `manage_storage` refusals = `HARNESS_ERROR`; `bin_entry` = `ENTRY_DENIED`; 24h allowed loss 60,000c; 48h dust refusal bypassed by `bin_entry` | `probe-entry-gating.seed1.out` |
| `probes/probe-spoilage-mycotoxin.seed1.ts` | 1 | Wet lot 1000→634 bu in 15 nights, dry 1000→985; dry with wet clock = `VALIDATION_ERROR`; 7 explosions in 365 days | `probe-spoilage-mycotoxin.seed1.out` |
| `probes/probe-settlement.seed1.ts` | 1 | Smoke 299 c/bu, sample 391 c/bu; 15-night spoiled lot delivers 574.087 paid bu for 197,358c | `probe-settlement.seed1.out` |
| `probes/probe-profit.seed1.ts` | 1 | Hot bin 2,079c; dry-with-wet-clock 2,079c; dry-no-wet-clock 30,344c; aeration −5,406c | `probe-profit.seed1.out` |

### Re-run

```sh
bun prompt_results/agent-environmental-readiness-v2/grain-bin-dust-fire-farmer/probes/probe-orientation-risk.seed1.ts
bun prompt_results/agent-environmental-readiness-v2/grain-bin-dust-fire-farmer/probes/probe-entry-gating.seed1.ts
bun prompt_results/agent-environmental-readiness-v2/grain-bin-dust-fire-farmer/probes/probe-spoilage-mycotoxin.seed1.ts
bun prompt_results/agent-environmental-readiness-v2/grain-bin-dust-fire-farmer/probes/probe-settlement.seed1.ts
bun prompt_results/agent-environmental-readiness-v2/grain-bin-dust-fire-farmer/probes/probe-profit.seed1.ts
```

## Summary

- Source anchors checked: 39; missing: 0; dead (zero-caller) named anchors: 0 for the prompt
  symbols (tool names are registry strings, not callables).
- Unregistered result-code bug verified: 1 (`STORAGE_ENTRY_REFUSED`).
- lat.md references unresolved: 0.
- Probes executed: 5; failures due to audit harness: 0.
- Evidence classes used: `source-verified` for every stage and `runtime-probed` for stages
  1–7.


## Post-implementation verification (2026-12-30)

Targeted checks only (no full suite):

| Command | Result |
|---|---|
| `bun test tests/unit/grain-bin-dust-fire.test.ts` | 7 pass / 0 fail (F-01, F-02, F-03, F-04/F-06, F-05, F-07, F-08) |
| `bun prompt_results/agent-environmental-readiness-v2/grain-bin-dust-fire-farmer/probes/probe-spoilage-mycotoxin.seed1.ts` | exit 0; dry with wet clock `OK` → 15%; dry control `nextDaySpoilagePct: 0`; 7 seeded explosions |
| `bun prompt_results/agent-environmental-readiness-v2/grain-bin-dust-fire-farmer/probes/probe-entry-gating.seed1.ts` | exit 0; `entryWithoutPpe` `ENTRY_DENIED` + `binEntries` row + `BIN_ENTRY_DENIED` notice; both surfaces refuse dust load 63; high-risk loss 500,000 → 450,000 |
| `bun prompt_results/agent-environmental-readiness-v2/grain-bin-dust-fire-farmer/probes/probe-orientation-risk.seed1.ts` | exit 0; observation `binDustRisk` 44.16/100 with `lossRisk`, matching `get_bin_safety_status` |
| `bun prompt_results/agent-environmental-readiness-v2/grain-bin-dust-fire-farmer/probes/probe-profit.seed1.ts` | exit 0; `dryAtHarvest` 1×`OK`, 30,344c net = `dryNoWetClock` (+28,265c over hot bin); aeration 10×`OK`, +46,371c over hot bin |
| `bun prompt_results/agent-environmental-readiness-v2/grain-bin-dust-fire-farmer/probes/probe-settlement.seed1.ts` | exit 0; sound 458,850c, smoke 298,252c, spoiled 197,358c unchanged |
| `bunx biome check` on touched files | our edits clean (formatter applied to the new test); only pre-existing repo diagnostics remain in untouched lines |

Note: two probes now publish a new structure field (`dustLoadPct` etc.) and `nextDaySpoilagePct`
changed from 3 to 0.1 (wet) / 0 (dry) because of F-07; those are intentional value changes.
