# Verification

Static re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree. No runtime probe was run (no explicit operator authorization; no `bun test`, full check chain, or live provider).

Evidence classes used: `source-verified` only. `committed-artifact` was consulted solely to record the fixed persona configuration (`docs/reference/scripted-year-baseline.json` → seed `"1"`, ruleset `standard`, 365 days); it is not treated as proof of today's behaviour.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/greenhouse-climate.ts#enableGreenhouseClimate` | yes | yes | yes | 3 |
| `src/farmbench/engine/greenhouse-climate.ts#setGreenhouseClimate` | yes | yes | yes | 3 |
| `src/farmbench/engine/greenhouse-climate.ts#advanceGreenhouseNight` | yes | yes | yes | 3 |
| `src/farmbench/engine/greenhouse-climate.ts#scoutGreenhouse` | yes | yes | yes | 3 |
| `src/farmbench/engine/greenhouse-climate.ts#greenhouseDiseaseFactor` | yes | yes | yes | 6 |
| `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/engine/labor-system.ts#createLaborSystem` | yes | yes | yes | 5 |
| `src/farmbench/engine/protected-cultivation.ts#buildProtectedStructure` | yes | yes | yes | 4 |
| `src/farmbench/engine/protected-cultivation.ts#advanceProtectedNight` | yes | yes | yes | 3 |
| `src/farmbench/engine/protected-cultivation.ts#protectedYieldFactor` | yes | yes | yes | 6 |
| `src/farmbench/engine/protected-cultivation.ts#frostBufferC` | yes | yes | yes | 16 |
| `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/engine/transplants.ts#raiseTransplants` | yes | yes | yes | 3 |
| `src/farmbench/engine/transplants.ts#useTransplantBatch` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` | yes | yes | yes | 5 |
| `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | yes | yes | yes | 11 |
| `src/farmbench/engine/postharvest.ts#buildPostharvestLine` | yes | yes | yes | 4 |
| `src/farmbench/engine/postharvest.ts#processHarvestLot` | yes | yes | yes | 9 |
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | yes | 32 |
| `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/engine/state/invariants-extra.ts#assertGreenhouseState` | yes | yes | yes | 3 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 516 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 26 |
| `src/farmbench/engine/postharvest.ts#postharvestProduceGrade` | yes | yes | yes | 2 |

## Source files cited

- `src/farmbench/engine/crop-completion.ts` — present
- `src/farmbench/engine/greenhouse-climate.ts` — present
- `src/farmbench/engine/labor-system.ts` — present
- `src/farmbench/engine/ledger.ts` — present
- `src/farmbench/engine/market-sale-paths.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/postharvest.ts` — present
- `src/farmbench/engine/protected-cultivation.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/state/invariants-extra.ts` — present
- `src/farmbench/engine/transplants.ts` — present
- `src/farmbench/tools/registry-work-order-planting.ts` — present
- `src/farmbench/tools/registry/crop-animal-expansion.ts` — present
- `src/farmbench/tools/registry/greenhouse.ts` — present
- `src/farmbench/tools/registry/market-channels.ts` — present
- `src/farmbench/tools/registry/markets-specialty.ts` — present
- `src/farmbench/engine/observe-views.ts` — present (protected/postharvest/transplant views)
- `src/farmbench/engine/observe-alerts.ts` — present (`postharvestAlerts`, greenhouse alert wiring)
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts` — present (`sell_spot`)
- `src/farmbench/engine/scheduler/index.ts`, `src/farmbench/engine/automation.ts` — present (Night caller paths)
- `src/farmbench/tools/registry/machinery-repair.ts` — present (`repair_structure` precondition)
- `src/farmbench/engine/infrastructure-assets.ts` — present (`constructReady` / `lastConstructWorkOrderId`)
- `src/farmbench/engine/finance/structure-wear-night.ts` — present (structure wear)
- `src/farmbench/tools/registry.ts` — present (`availableToolsForState`)

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/crops.md` | yes |
| `lat.md/crop-operations.md` | yes |
| `lat.md/precision-agronomy.md` | yes |
| `lat.md/compliance-trade.md` | yes |
| `lat.md/marketing-channels.md` | yes |
| `lat.md/weather.md` | yes |
| `lat.md/environmental-systems.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/runner-scripts.md#Stress packs and scenario families` | yes |
| `lat.md/validity-evidence.md#Coverage and methodology` | yes |
| `lat.md/error-model.md#Validation boundaries` | yes |
| `lat.md/validity.md#Publication gates` | yes |

## Whole-loop verification status

| Stage document | Evidence matrix | Complete trace | Runtime probe |
|---|---|---|---|
| [01-orientation.md](01-orientation.md) | yes | yes | none |
| [02-capital-setup.md](02-capital-setup.md) | yes | yes | none |
| [03-transplants.md](03-transplants.md) | yes | yes | none |
| [04-planting-tending.md](04-planting-tending.md) | yes | yes | none |
| [05-harvest-postharvest.md](05-harvest-postharvest.md) | yes | yes | none |
| [06-sale-profit.md](06-sale-profit.md) | yes | yes | none |

## Summary

- Anchors checked: 26
- Missing anchors: 0
- Zero-caller anchors: 0
- Unexported anchors: 0
- lat.md references unresolved: 0
- Findings: GRH-01 (High), GRH-02 (High), GRH-04 (Medium), GRH-07 (Medium), GRH-06 (Low), GRH-08 (Low), GRH-09 (Low), GRH-10 (Low); GRH-03 and GRH-05 acknowledged resolved.
- Runtime: not re-probed; no runtime success claimed.
