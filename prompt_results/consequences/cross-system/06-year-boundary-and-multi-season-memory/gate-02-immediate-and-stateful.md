# Gate 2 — Immediate and stateful

- **Verdict: Pass (source-verified).**
- **Evidence class:** source-verified.
- **Question:** does the failure stamp a persisted legacy field with cause and year/day identity?

## Trace tuple

| Element | Detail |
|---|---|
| Public tool/action and schema | As gate 1. Triggering calls map to specific fields: `spray_field`/`plant_field` → `FieldState.{plantBackUntilYear, plantBackUntilDay, plantBackAppliedYear, plantBackAppliedDay, plantBackRequiredDays}`; do-nothing stand → `weedSeedbank`/`herbicideCarryover`; wet till/plant → `compaction`/`deepCompaction`/`rootingDepthCm`; `manage_livestock report_disease` → `HerdState.disease`; `quarantine_herd` → `quarantineUntilDay`; `establish_perennial_block` → `perennialBlock.establishedYearIndex`; `prune`/`thin` → `lastPrune*`/`lastThinYearIndex`; forward default → scheduled `contract_buyback_lien`/collection; unpaid obligation → ledger `accounts_payable` + per-year marker. |
| Registration / availability | Tools are in `TOOL_REGISTRY`; see gate 1. |
| Handler | Field/spray handlers in `tools/registry/field-work.ts`; disease/health in `tools/livestock/livestock.ts`; blocks in `tools/registry/perennial-blocks.ts`; finance in `tools/registry/finance.ts`. |
| Engine mutation | `FieldState` (`state/field-state.ts:26`), `HerdState` (`state/herd-state.ts:296` `disease`), `PerennialBlockState`, `NoticeState` (`state/record-state.ts`, `yearIndex` required), `LedgerState` postings. |
| Scheduler / Night caller | `agronomy.ts` updates `weedSeedbank`/`herbicideCarryover`/`compaction` every tick; `livestock-tick.ts` calls `advanceHerdDisease`; `bees.ts`/`bees-winter-storage.ts` write apiary storage; `finance-system.ts` writes obligations; `market-system.ts` writes contract/default/collection state. |
| Persisted state (immediate stamp) | `weedSeedbank` 0..1, `herbicideCarryover` 0..1, `compaction` 0..1, `deepCompaction` 0..1, `rootingDepthCm` cm, `fieldHistory[{cropId, yearIndex, yieldPerAcre?}]` (4-season bound), `plantBackUntilDay` + `plantBackUntilYear`, `herd.disease{daysRemaining, quarantined, withinHerdPrevalencePct}`, absolute `quarantineUntilDay`, `perennialBlock{establishedYearIndex, establishedDay, yieldHistory, lastPrune*, frostInjuryPct, diseasePressurePct}`, `scheduled` items with `dueYearIndex`, `finance` balances, `extendedSystems.marketSalePaths.blacklistedBuyers`, `neighbours[].standing` + `lastInteractionYearIndex`. |
| Observation / alert | `weed:<fieldId>:seedbank`, `weed:<fieldId>:carryover`, `soil:deep_compaction_carryover:<fieldId>`, `perennial:prune:<fieldId>`, `perennial:disease:<fieldId>`, `perennial:frost:<fieldId>`, `perennial:harvest:<fieldId>`, `withdrawal:<herdId>`, `biosecurity:standstill:<herdId>`, `contract:blacklist:<buyer>`, `NOTICE-OVERDRAFT-DISTRESS-*`. |
| Recovery action | Paid cleanup/rip/prune/treat/repay; see gate 7. |
| Buyer / disposal gate | `livestockSaleGate` consumes `herd.disease` and `quarantineUntilDay`; `buyerStandingBlock` consumes blacklist; harvest grade consumes compaction/deep compaction. |
| Ledger / NAV settlement | `postLedgerEntry` with once keys; `environmentalQualityBreakdown` prices soil/standing; `computeNav`/`forcedLiquidationNav`. |
| Exact source symbols | `state/field-state.ts#FieldState`; `state/herd-state.ts#HerdState.disease`; `state/record-state.ts#NoticeState.yearIndex`; `state/foundation-seams.ts#HealthEpisodeState`; `engine/livestock-disease.ts#advanceHerdDisease`; `engine/soil.ts#advanceWeedSeedbank`, `#decayHerbicideCarryover`; `engine/soil-grading.ts#deepCompactionCarryover`, `#DEEP_COMPACTION_CARRYOVER_ID`, `#DEEP_COMPACTION_ENABLING_TOOL`, `#COMPACTION_PROJECTION_ID`; `engine/perennial-blocks.ts#establishBlock`. |

## Identity checks

- Year-bearing stamps exist for the main surfaces: `fieldHistory[].yearIndex`, `plantBackUntilYear`, `perennialBlock.establishedYearIndex`, `scheduled[].dueYearIndex`, `NoticeState.yearIndex`, `herd.quarantineUntilDay` (absolute ordinal), stored-lot `storedYearIndex/Day`.
- **Gap:** `field.deepCompaction` has no year stamp, so the elapsed-year carry (0.9^years) is only computed in the alert's forward projection; see F-03.
- **Gap:** `weedSeedbank` and `herbicideCarryover` are level fields with no cause/year stamp (the alert text is derived from current level only), though their level is the persisted legacy truth and it persists.

## Evidence class note

All statements are from reading current source; no fixed-seed probe was run.
