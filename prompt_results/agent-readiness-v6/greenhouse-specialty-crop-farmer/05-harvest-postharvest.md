# 05 — Harvest and postharvest

## Scope

`harvest_field`, `build_postharvest_line`, `process_harvest_lot`, and `get_postharvest_status`; trace daily capacity, labor/energy, trim loss, positive-quantity `*-GRADED` lots, grade-table pricing, storage, and caller-price rejection.

## Verdict

**Fully functional (source-verified)** with one material pricing-gate caveat recorded in stage 6 (GRH-10). Capacity, labour/energy, trim loss, positive-quantity graded ids, grade flooring and the seven-day dated shelf life all route through the engine.

## Evidence matrix

| Gate | Result | Source evidence |
|---|---|---|
| Exposed | yes | `build_postharvest_line` (141), `process_harvest_lot` (142), `get_postharvest_status` (143) in `crop-animal-expansion.ts#cropAnimalExpansionToolEntries`; `harvest_field` in `field-work.ts`; `dispose_expired_finished_good` in `value-added-processing.ts` |
| Reachable | yes | no prerequisite; `buildPostharvestLine` refuses repeat kind `ALREADY_INSTALLED`, 8-line cap, short cash; `processHarvestLot` refuses missing line/lot, non-positive quantity, pledged lot, already graded lot, crop-share reservation, wrong line/unit, capacity overrun, short cash |
| Executed | yes | `buildPostharvestLine` → `structures` + `postharvest.lines`; `processHarvestLot` → cuts raw lot, mints graded lot, posts ledger |
| Effective | yes | daily capacity from `POSTHARVEST_LINES[kind].capacityKgPerDay` × condition; trim loss; premium; `postharvestProduceGrade` caps by storage loss/bruise/chilling; `gradedShelfLifeDays = 7`; `advancePostharvestNight` writes down once |
| Observable / recoverable | yes | `get_postharvest_status` capacity + graded lots; `postharvestAlerts` capacity and shelf-life with enabling tools; `get_observation` `postharvest` view |
| Settled / durable | yes | build posts `equipment`/`cash` and adds a NAV structure; processing posts `labor`+`utilities` / `cash` (plus `inventory`/`other_income` for the uplift); expiry posts `losses`/`inventory`; disposal posts `losses`/`inventory`+`cash` (once key) |
| Repeatable | yes | one line per kind; day-keyed processed map pruned to 3 keys / 7 days; graded ids collision-checked |

## Complete trace

| Public tool / action | Schema & registration | Availability predicate | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV settlement | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| `harvest_field` | `field-work.ts#fieldWorkToolEntries` | `M/A/E` | `createHarvestWorkOrder` → `applyHarvestCompletion` | computes yield (includes `protectedYieldFactor(field)` at `crop-completion-harvest.ts:907`), grade, moisture, creates inventory lot | scheduler completion | `field.cropStand`; `harvestSummaries` | `harvestExplainView`, field observation | no cash at harvest; inventory lot booked | `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` | source-verified |
| `build_postharvest_line` (`lineKind`/`kind`) | `crop-animal-expansion.ts` order 141, `M/A/E` | phase `M/A/E` | `buildPostharvestLine` | refuses duplicate kind / 8-cap / short cash; appends `POST-<year>-<n>` line + `structures` row (`capacityKgPerDay`, `resaleValueCents = capitalCents`) | none | `assertGreenhouseState` not involved; `invariants-extra.ts:168-193` caps lines and validates day maps | `get_postharvest_status.lines`; observation `postharvest.lines` | `equipment` debit / `cash` credit `capitalCents`; NAV `structures` bucket | `src/farmbench/engine/postharvest.ts#buildPostharvestLine` 368 | source-verified |
| `process_harvest_lot` (`lotId`, `lineId`) | `crop-animal-expansion.ts` order 142, `M/A/E` | phase `M/A/E` | `processHarvestLot` | checks line condition, lot quantity > 0, no lien, not already graded/processed, no crop-share reservation, flower/non-flower line match, unit conversion, remaining daily capacity (condition-scaled); consumes `min(lotKg, remaining)`; mints `<lot>-GRADED` (collision-safe suffix); trim loss; `postharvestProduceGrade`; stamps `gradedAtYearIndex/Day`, `gradedShelfLifeDays:7`, `gradedSpoiled:false`, `sourceLotId` | Night `advancePostharvestNight` ages/ writes down expired lots | `postharvest.processedKg` pruned; validates daily totals and 3-key cap | `get_postharvest_status.gradedLots` (age, shelf life, spoiled, enabling tool); `postharvestAlerts` | `labor` + `utilities` debit / `cash` credit; optional `inventory` debit / `other_income` credit for the uplift | `src/farmbench/engine/postharvest.ts#processHarvestLot` 508; `#postharvestProduceGrade` 108 | source-verified |
| `get_postharvest_status` | order 143, `*` | phase `*` | handler | none | none | reads state | `capacityRemainingKgByLine`, `gradedLots` | none | `crop-animal-expansion.ts` | source-verified |
| `dispose_expired_finished_good` | `value-added-processing.ts` | `M/A/E` | `disposeExpiredGradedLot` | removes a spoiled graded lot; once-keyed | none | removes inventory row | alert points to it | `losses` (value + `LOT_DISPOSAL_COST_CENTS`), `inventory` credit, `cash` credit; once key | `src/farmbench/engine/postharvest.ts#disposeExpiredGradedLot` | source-verified |

## Caller-price rejection

`process_harvest_lot` accepts only `lotId` and `lineId`; the settlement price and grade come from persisted lot value, `POSTHARVEST_LINES` profile and `postharvestProduceGrade`. Any caller price/grade key is not read by the handler and is bounded by the generated schema (`COMMON_TOOL_ARG_KEYS` contains no free-form price path). Caller `quantity` is not accepted; the line consumes up to remaining daily capacity (`Math.min(lotKg, remaining)`), which is disclosed in the result as `premiumCents`, `costCents`, `lotId`.

## Grade-table pricing caveat (see GRH-10)

`settledLotPriceCents` (used by `sell_direct`, `sell_spot`, and `settle_specialty_contract`) prices `A` grade at the market quote and floors payable at `min(book value, grade-adjusted market)` unless the outlet passes `bookValueIsCostBasisOnly`. `sell_direct` does pass it and raises `marketPriceCentsPerUnit` to `max(channelPrice, gradedRegisterPrice)`; `sell_spot` and `settle_specialty_contract` do not. The packhouse premium is therefore fully realisable only through `sell_direct` (GRH-10, Low).

## Evidence class

`source-verified` only. No runtime probe was run.
