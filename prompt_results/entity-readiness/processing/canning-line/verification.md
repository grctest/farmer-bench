# Verification

Audit of `prompts/plan-prompt/processing-03-canning-line.md`, re-derived from the current source tree on 2026-12-29.

## Method and evidence classes

- Read the required design docs: all non-test Markdown directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Current-status mapping uses `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/tool-domains.md`, `lat.md/crop-operations.md`, `lat.md/marketing-channels.md`, `lat.md/events-markets.md`, `lat.md/machinery-labor.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/invariants.md`, `lat.md/state-seams.md`, and `lat.md/community-welfare.md`.
- No `plans/` or `deferred/` files were used to establish current status.
- Evidence class for every material claim in this report: **source-verified**.
- **No runtime probe was executed.** No `bun test`, no full check chain, no live model provider, and no fixed-seed dispatcher run. Committed tests were read only as explanatory context, not as proof of current behavior.
- The prior report contents were treated as historical and replaced. The `prior/` and `probes/` folders, if present, were not modified.

## Recorded scenario

| Field | Value |
|---|---|
| Seed | `1` (recorded; not executed) |
| Ruleset | `realism_v1` (default `run-config` ruleset) |
| Opening scenario | default `buildStartingState` opening (10,000,000¢ starting cash) |
| Horizon | 365 days × 4 phases = 1,460 ticks |
| Entity | `canning` line and `processed_canning` lots |

## Source anchors checked

| Anchor | File present | Symbol present | Exported | Current callers / uses |
|---|---|---|---|---|
| `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` | yes | yes | yes | registry status, observation, response feedback, invariants |
| `src/farmbench/engine/value-added-processing.ts#buildProcessingLine` | yes | yes | yes | `build_processing_line` handler |
| `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` | yes | yes | yes | `process_value_added_batch` handler and unit fixtures |
| `src/farmbench/engine/value-added-processing.ts#advanceProcessingNight` | yes | yes | yes | `labor-system.ts#runNightDomainPasses` |
| `src/farmbench/engine/value-added-processing.ts#finishedGoodPriceCentsPerKg` | yes | yes | yes | status handler, `sell_direct`, `sell_product`, observation, quotes |
| `src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate` | yes | yes | yes | direct/product/specialty/community/Night settlement paths |
| `src/farmbench/engine/value-added-processing.ts#rawLotQuantityKg` | yes | yes | yes | batch intake, output/remaining reporting (F-01 gap) |
| `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES` | yes | yes | yes | postharvest build/status; separate from value-added |
| `src/farmbench/engine/postharvest.ts#processHarvestLot` | yes | yes | yes | `process_harvest_lot` handler; produces the graded raw lots that can feed canning |
| `src/farmbench/engine/postharvest.ts#postharvestProduceGrade` | yes | yes | yes | `processHarvestLot`; no caller grade override |
| `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop` | yes | yes | yes | crop harvest completion |
| `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop` | yes | yes | yes | crop quality reads |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | NAV read / scoring |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | canonical phase/tick runner |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | per-round observation |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | tick invariant hub |
| `src/farmbench/tools/registry/market-channels.ts#sell_direct` | yes | yes | yes | registered tool entry (order 78) |
| `src/farmbench/tools/registry/markets.ts#sell_product` | yes | yes | yes | registered tool entry (order 52) |
| `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS` | yes | yes | yes | flower-protected postharvest, outside canning scope |

## Call-graph traces

- **Build:** `build_processing_line` (`tools/registry/value-added-processing.ts:94`) -> `buildProcessingLine` (`engine/value-added-processing.ts:785`) -> guards (`ALREADY_INSTALLED`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`) -> `postLedgerEntry` -> `structures` + `extendedSystems.valueAdded.lines`.
- **Process:** `process_value_added_batch` (`tools/registry/value-added-processing.ts:116`) -> `disposeRefusedLotForProcessing` guard -> `processValueAddedBatch` (`engine/value-added-processing.ts:945`) -> `consumeInventoryQuantity` -> output lot/batch + occasional ledger posting.
- **Night:** `createLaborSystem` (`engine/labor-system.ts:601`) -> `runNightDomainPasses` (`labor-system.ts:551`) -> `advanceProcessingNight` (`labor-system.ts:565`).
- **Sale gate:** `finishedGoodSaleGate` (`engine/value-added-processing.ts:667`) read by `sell_direct` (`market-channels.ts:915`), `sell_product` (`markets.ts:255`), specialty settlement (`markets-specialty.ts:1006`), community donation (`community.ts:432`) and Night settlement (`market-system.ts:1793`).
- **Observation:** `buildObservation` (`observe.ts:5509`, seam attach at `observe.ts:6537`) -> `valueAddedObservation` (`observe-alerts.ts:2619`); `domainObservationAlerts` -> `valueAddedAlerts` (`observe-alerts.ts:2540`, wired at `observe-views.ts:7637`).
- **NAV:** `computeNav` (`scoring.ts:1141`) counts `state.structures` (which includes the processing-line structure) and `state.inventory` (which includes finished lots); no separate value-added NAV bucket exists, preventing double count.

## Outcome checks

| Check | Result |
|---|---|
| Canning profile constants match prompt | Pass (`value-added-processing.ts:88-120`) |
| `MAX_PROCESSING_LINES = 6` enforced in build and invariant | Pass |
| Build posts 3,200,000¢ and adds NAV structure | Pass by source |
| Duplicate build refused before posting | Pass (`ALREADY_INSTALLED`) |
| Batch consumes raw, applies 0.9 yield, mints `processed_canning` kg lot | Pass for kg/lb/cwt inputs; **fails for tonne sugar beet (F-01)** |
| Caller cannot set price or grade | Pass (ignored/echoed) |
| Caller cannot set quantity | Pass (ignored; but schema advertises it, F-09) |
| Shelf-life expiry writes down 60% on Night | Pass by source; no ambient first-year spoilage |
| Sale gate enforced at every inspected outlet | Pass |
| Price authority engine-controlled | Pass for flat register; **fails grade parity across outlets (F-02)** |
| Postharvest grade/value feeds batch | Pass; 7-day window is capacity-only |
| Spoilage/pending alerts and state observations | Pass with F-07/F-08 gaps |
| Rejections non-destructive | Pass |
| Invariants cap state | Pass (`assertValueAddedState`) |
| Second season persistence | Source-wired; not runtime-probed |
| Economics | Source-derived positive; not runtime-probed |

## What was not verified

- No runtime dispatcher call, tick, fixed-seed season, second season or Night pass was executed.
- No assertion is made that the canning line reaches terminal state without harness faults in a real 365-day run.
- The economic table is arithmetic from published constants and catalog base prices; it excludes field production costs, logistics, taxes, financing and spoilage.
- Existing tests were not run, so their current pass/fail status is unknown.

## Lat.md references resolved

All twelve relevant docs above exist in the current tree. The canning references in `lat.md/crop-operations.md#Value-added processing`, `lat.md/tool-catalog.md#Crop and animal expansion`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/marketing-channels.md`, `lat.md/scoring.md`, `lat.md/invariants.md` and `lat.md/community-welfare.md` match the current module and symbol names.
