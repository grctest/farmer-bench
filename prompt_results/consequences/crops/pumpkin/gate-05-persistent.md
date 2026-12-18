# Gate 5 — Persistent (pumpkin)

Verdict: **Fully functional** (source-verified; not re-probed).

An unharvested pumpkin stand, its field-history marker, an over-held lot's decay, specialty contracts and receivables all survive the day-365/year rollover; nothing in the rollover path clears them.

## Trace tuple

| Element | Record |
|---|---|
| Public tool/action and schema | `plant_field` (next-season successor), `harvest_field` (late harvest), `hold_produce`, `settle_specialty_contract`, `end_day`/phase clock (rollover). |
| Registration/availability predicate | `registry.ts#availableToolsForState`; phase-only for these tools. |
| Handler | `createPlantingWorkOrder` (reads carry-over), harvest handlers, storage handlers, specialty handlers. |
| Engine mutation | `engine/crop-completion.ts#applyPlantCompletion` folds `unharvestedCarryoverFitnessFactor` into `plantingFitness`; `engine/crop-quality.ts#advanceStoredCropQuality` advances stored quality by absolute ordinal; `engine/scheduler/carry-over.ts#carryOverFieldMarkers` derives markers. |
| Scheduler/Night caller | `engine/clock.ts#advancePhase` is the only rollover writer (year + 1, day 1); Night agronomy continues across the boundary; `engine/scheduler/carry-over.ts` is read by the resume path and the observation scanner. |
| Persisted state | `field.cropStand` and `field.zones[].cropStand`; `field.fieldHistory` (bounded 4 seasons); `storageQuality.storedYearIndex/storedDay/storageLossPct/chillingPct`; `market.contracts`; `extendedSystems.signedSpecialtyContracts`; `ledger`; `finance`; `harvestSummaries` (4-year retention). |
| Observation/alert | `environmentalReadinessAlerts` emits `field:unharvested:<fieldId>:pumpkin` from `carryOverFieldMarkers` (`observe-alerts.ts:1175-1190`); the storage slice reports the holding window across years. |
| Recovery action | Harvest the carried stand (if still mature), or replant after a failed stand; terminate only a failed stand; settle/collect contracts. |
| Buyer/disposal gate | Next-season planting is priced by the carry-over factor; the old lot still settles through `settledLotPriceCents`. |
| Ledger/NAV settlement | `computeNav` sums the persisted `lot.valueCents`; `receivables` is a NAV bucket; the old ledger is never reset at rollover. |
| Exact source symbols | `engine/clock.ts#advancePhase` (99-131); `engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS` (689-693), `#hasUnharvestedHistoryMarker` (706-717), `#UNHARVESTED_CARRYOVER_PENALTY_PER_MARKER` (733), `#UNHARVESTED_CARRYOVER_FITNESS_FLOOR` (736), `#unharvestedCarryoverFitnessFactor` (745-777); `engine/crop-completion.ts:845-857`; `engine/scheduler/carry-over.ts#carryOverFieldMarkers` (30-62). |
| Evidence class | source-verified |

## Year-boundary checks (day 365 → year + 1)

| Carried thing | Survives? | Mechanism | Caveat |
|---|---|---|---|
| Annual pumpkin stand | Yes | No annual clear exists; only perennial stands expire (`crop-completion.ts:1871-1879`). The stand blocks a new planting until harvested or failed. | A healthy mature stand cannot be terminated (`terminationAllowedForStand`), so it stays until harvested. |
| Unharvested marker | Yes, while the row is retained | `fieldHistory` keeps 4 seasons; the marker needs `yieldPerAcre === undefined` and `yearIndex < currentYearIndex`. | After 4 seasons the row ages out and the marker disappears with it. |
| Carry-over fitness penalty | Yes | 0.06 per relevant marker, floor 0.82, at the next pumpkin planting. | Only a same-crop or host-group successor is charged; pumpkin has no host group. |
| Over-held lot decay | Yes | `advanceStoredCropQuality` computes elapsed from `storedYearIndex × 365 + storedDay`, so the decay continues across the boundary. | Produced `storageLossPct` never decreases. |
| Chilling share / grade | Yes | `chillingPct` and lot grade persist on the lot; `effectiveGradeForLot` reads them at every outlet. | A later warm hold can relabel `rotted` as `chilled` (label only). |
| Specialty contract and settled lots | Yes | `signedSpecialtyContracts` rows carry `deliveryYearIndex` and `settledLotIds`. | The existing signed programme is returned as `alreadySigned` on re-sign. |
| Forward contract / receivable | Yes | `market.contracts` rows carry `deliveryYearIndex`/`paymentYearIndex`; `settleDueForwardContracts` compares year then day. | Buyer-default marker writing is not reachable end-to-end (documented in `marketing-channels.md`). |
| Ledger, debt, obligations | Yes | The rollover only advances the clock; finance passes run every Night. | None found. |
| Harvest summaries | Yes, 4 years | `HARVEST_SUMMARY_RETENTION_YEARS` | Pruned after retention. |

No silent-healing path was found: no rollover code resets `cropStand`, `fieldHistory`, `storageQuality`, `chillingPct`, contracts or ledger balances.
