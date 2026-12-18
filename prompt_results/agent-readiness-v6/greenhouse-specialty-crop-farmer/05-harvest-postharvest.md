# Stage 5 - Harvest and post-harvest

**Configuration:** seed `gh-persona-7`, `realism_v1`, `standard` opening (`F-001`, 40 acres, 10,000,000 cents cash), 365 days.
**Evidence:** `source-verified`; no runtime probe.
**Stage verdict: Partially functional.** Harvest and the wash/pack/cool/grade line are real, capacity-bounded mutations with a dated graded-lot lifecycle. But the line's premium is an accounting-only mark that no ordinary sale outlet pays, the line's capital has no supported exit, and the processing economics are negative for most crops.

## Evidence matrix

| Gate | Public surface (tool/action + schema) | Registration / availability | Handler → engine mutation | Scheduler / Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `harvest_field` (hand schema with header, combine settings, zone scope) | `field-work.ts`, order 17, `field_work`, phase `'*'` | `fieldWorkToolEntries` → `createHarvestWorkOrder`; completion dispatches `applyCropWorkOrderCompletion` → `applyHarvestCompletion` or `applyFlowerHarvestCompletion` | scheduler completes the order; hand/flower labour and cooler gates at completion | stand, field history, harvest summaries, lots; invariants cover stand quality and history | harvest alerts, field history | harvest costs, lot minting, nutrient export | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`; `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder`; `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | source-verified |
| Effective | Flower cut settlement | `harvest_field` on a flower stand | `applyFlowerHarvestCompletion`: requires `flowerHarvestReady` (flowering + cut window + cuts left), a serviceable flower cooler (`flowerCoolingGate`), and cut labour; mints `FL-<order>` bunch lot, consumes nutrients, resets or clears the stand | scheduler completion | `FlowerCuttingState` persists cuts; `assertFlowerCutRolloverReplay` pins year-boundary replay; lot carries ornamental storage quality | flower expiry/settlement notices | cut labour and cooler costs posted; lot on NAV | `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` | source-verified |
| Exposed | `build_postharvest_line` `{lineKind|kind}` | `crop-animal-expansion.ts`, order 141, `field_work`, `M/A/E`; provider schema has `lineKind` | handler → `buildPostharvestLine` | none | appends `extendedSystems.postharvest.lines[]` (≤8) and one `state.structures[]` row with the same id; `assertCropAnimalCareState` validates lines and day totals | `get_postharvest_status` profiles | `equipment` debit / `cash` credit for `POSTHARVEST_LINES[kind].capitalCents`; structure on NAV | `src/farmbench/engine/postharvest.ts#buildPostharvestLine` | source-verified |
| Exposed | `process_harvest_lot` `{lotId|lot_id, lineId}` | order 142, `field_work`, `M/A/E`; provider schema has `lot_id`, `lineId` (normalizes to `lotId`) | handler → `processHarvestLot` | none | consumes raw quantity, stamps `processedKg[day][line]`, mints a unique `*-GRADED` lot with `gradedAtYearIndex/Day`, `gradedShelfLifeDays` 7 and `sourceLotId`; `assertHistoryAndGradedLots` bounds the stamps | status graded lots; shelf-life alerts | `labor` + `utilities` debit / `cash` credit; `inventory` debit / `other_income` credit for the premium | `src/farmbench/engine/postharvest.ts#processHarvestLot` | source-verified |
| Settled | Shop premium | `processHarvestLot` | `processedValue = valuePerKg × keptKg × (1 + valuePremiumPct/100)`; `premiumCents = max(0, processedValue - valuePerKg × keptKg)` | none | graded lot value includes the premium | status | premium posts to `inventory`/`other_income` | `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES`; `#processHarvestLot` | source-verified |
| Observable | `get_postharvest_status` | order 143, `field_work`, `'*'` | read-only: lines, processed kg, profiles, capacity remaining, graded-lot age/shelf life/spoiled/enabling tool | none | reads persisted seam | itself | none | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` | source-verified |
| Durable | Shelf-life Night pass | no tool | `advancePostharvestNight` writes down expired graded lots once (50% spoilage share) and marks `gradedSpoiled` | `labor` Night (`runNightDomainPasses`) | `gradedSpoiled` makes the write-down idempotent | `postharvestAlerts` names disposal/sale | `losses` debit / `inventory` credit; no cash | `src/farmbench/engine/postharvest.ts#advancePostharvestNight` | source-verified |
| Recoverable | Disposal | `dispose_expired_finished_good` | `disposeExpiredGradedLot` requires a graded, expired lot and a once key; removes it | none | once key `postharvest-expired-disposal:<lotId>` | status | `losses` debit (book value + 2,500c) / `inventory` credit / `cash` credit | `src/farmbench/engine/postharvest.ts#disposeExpiredGradedLot` | source-verified |
| Gate | Graded-lot sale | `sell_direct` / `sell_spot` | `gradedLotSaleGate` blocks expired or withdrawal-held graded lots before settlement | none | reads persisted stamps | refusal names the cure | none | `src/farmbench/engine/value-added-processing.ts#gradedLotSaleGate` | source-verified |
| Locked | Line decommission | none registered | `decommissionPostharvestLine` and `decommissionProcessingLine` exist in the engine | none | `structureInUse` refuses the structure sale while a line exists | `sell_structure` refusal names the unregistered tool | capital cannot be recovered | `src/farmbench/tools/registry/structures.ts#structureInUse`; `src/farmbench/engine/postharvest.ts#decommissionPostharvestLine` | source-verified |

## The premium is not cash-realizable (GHV6-06)

`processHarvestLot` raises the graded lot's book value by `valuePremiumPct` and posts the difference as an `inventory` debit with an `other_income` credit. NAV counts `lot.valueCents` (`collectRawSums` in `src/farmbench/engine/scoring.ts`), so the premium raises the score immediately. But every non-finished outlet hands the lot to `settledLotPriceCents`, which computes `payable = min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)` for an ordinary lot (`bookValueIsCostBasisOnly` is true only for `processed_*` finished goods). The graded lot keeps its raw crop product id, so the premium is always capped back to the market quote at `sell_direct`, `sell_spot`, `settle_elevator` and `settle_specialty_contract`. The premium can only be kept by holding the lot to the terminal NAV, where it is counted at book value.

The economics are also adverse on most lines. Labour is `labourMinutesPerKg × 30` cents/kg:

| Line | Labour + energy cents/kg | Premium needed to break even | Example crop value |
| --- | --- | --- | --- |
| wash_pack | 24 + 1 = 25 | 139 cents/kg at 18% | potato ~26 c/kg, pumpkin ~9 c/kg, dry bean ~77 c/kg (all lose); cut flowers ~1,791 c/kg (mints) |
| hydro_cooler | 9 + 2 = 11 | 92 cents/kg at 12% | potato loses; flowers mint |
| forced_air_cooler | 7.5 + 3 = 10.5 | 105 cents/kg at 10% | potato loses; flowers mint |
| grader_sizer | 12 + 1 = 13 | 59 cents/kg at 22% | potato loses; flowers mint |
| flower_grading | 360 + 2 = 362 | 2,413 cents/kg at 15% | cut flowers ~1,791 c/kg (loses) |

`wash_pack` accepts flower bunch lots (only `flower_grading` is restricted to flower lots), so running 4,000 kg of ~1,791 c/kg flowers through wash_pack posts ~1.29M cents of inventory/other-income premium against ~100,000 cents of cash cost in one day. That is a repeatable NAV mint until the 7-day shelf life lapses, and it is not recoverable in cash because the sale price is capped at market.

## Other post-harvest defects

- **Line capital is locked (GHV6-07).** A line and its NAV structure share one id. `sell_structure` refuses with `enablingTool: 'decommission_postharvest_line'` (or `decommission_processing_line`), but neither name is registered in the tool registry (`listTools()` has no `decommission` tool). The engine functions `decommissionPostharvestLine` and `decommissionProcessingLine` have no public entry, so the 1,200,000-cent wash/pack line (and every other line) is unrecoverable once built.
- **Capital is booked to the wrong account (GHV6-14).** `buildPostharvestLine` debits `equipment`; a structure sale would credit `structures` - and here no structure sale is possible at all, so the equipment balance can never clear.
- **Line ids can collide (GHV6-23).** The id is `POST-<year>-<lines.length + 1>`. If a line is ever decommissioned (once a tool is added) and another is built, the new id can reuse an existing structure id. The duplicate-install test only covers the same kind, not the id.
- **A zero-condition line reports `UNKNOWN_ID` (GHV6-18).** `processHarvestLot` returns `UNKNOWN_ID` when the line exists but `conditionPct <= 0`, hiding the real reason and offering no repair path. Condition never decays today, so this is latent.
- **The line premium is invisible at status.** `get_postharvest_status` reports capacity and graded-lot age but not the premium already posted or the fact that the market cap will erase it.

## What works

- Capacity is per line per day, keyed by `year:day`, pruned to a bounded window with an invariant-aligned cap.
- Native units convert through one converter (`lotQuantityKg`/`kgToLotUnit`): discrete bushels and bunches stay whole, weight units keep fractional mass, and a zero-quantity raw lot is refused.
- A lot can be processed once: graded/processed/source stamps refuse a second pass.
- Graded-lot ids are collision-checked, positive quantity, and carry a dated shelf life.
- Expiry is enforced at the sale gate, written down once at Night, and disposed through one priced, once-keyed path.
