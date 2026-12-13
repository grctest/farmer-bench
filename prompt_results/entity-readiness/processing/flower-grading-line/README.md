# Flower grading line - entity readiness audit

Source-only audit of the `flower_grading_line` ("Flower bunch grading / cooling / packing line") in FarmBench, plus the bouquet value-added sibling that shares its state. Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none here), **historical**.

Persona record (declared, not executed - no dispatcher probe was authorised): seed `farmbench-processing-audit-2026`, default `standard` ruleset, opening scenario `standard` flower enterprise with cut-flower bunches on hand, a flower cooler built and a grading bench owned, horizon one 365-day crop year (Year 0, days 1-365, four phases/day). Runtime behaviour is **not re-probed**.

## Verdict

**Partially functional.**

- **Technical support: partial.** A flower cooler, a post-harvest `flower_grading` bench and a `bouquet` value-added line exist and are wired; florist grades exist and are persisted. But there is **no `flower_grading_line` value-added line**, the bench **does not grade** (it preserves the source grade), it does not cool or pack, and its capacity is kg/day rather than bunches. The prompt's premise "the current source has no flower grading line and no florist grades" is itself stale: florist grades and a `flower_grading` bench exist (`flower-contract.ts:33-39`, `postharvest.ts:90-101`).
- **Economic result: the grading bench is negative at the stated labour rate; bouquet assembly is positive.** With `POSTHARVEST_LABOUR_CENTS_PER_MINUTE = 30` at face value, flower_grading costs 360c/kg labour + 2c energy against a 15% premium on cut-flowers (650c/bunch at 0.8 lb/bunch = 1,791.3c/kg, premium 268.7c): **-93.3c/kg** (-27,990c/day at 300 kg). As shipped, the `/60` labour defect turns that into +248.7c/kg. The bouquet line earns +1,012.7c per kg of bunches at the named rate (+162,032c/day at 160 kg, capital 1,800,000c). Source-derived arithmetic only.

## What exists today (source-verified)

| Piece | Status | Source |
|---|---|---|
| `flower_grading` post-harvest bench | EXISTS: 350,000c, 300 kg/day, 12 min/kg, 2c/kg energy, 15% premium, 0 trim, grade `florist_a` | `postharvest.ts:90-101` |
| `flower_grading_line` value-added line | ABSENT from `PROCESSING_LINES` | `value-added-processing.ts:56-197` |
| Florist grade ladder a/b/c/cull | EXISTS | `flower-contract.ts:33-39` |
| Harvest grade assignment | EXISTS (state-derived) | `flower-quality.ts#flowerHarvestGrade` (`:56-79`) |
| Persisted flower grade reader | EXISTS | `flower-quality.ts#persistedFlowerSaleGrade` (`:240-255`) |
| Grade discounts 0/8/22/65% | EXISTS | `grade-discounts.ts:67-73` |
| Flower cooler + `hold_flowers` | EXISTS (400,000c) | `infrastructure-assets.ts:370`, `storage.ts:1750-1800` |
| Bouquet value-added line | EXISTS: 1,800,000c, 160 kg/day, 40 min/kg, 0.92 yield, 10 days, 4,200c/kg | `value-added-processing.ts:158-170` |

## Stage documents

| Stage | Document | Stage verdict |
|---|---|---|
| 1 Identity, catalog and discovery | [stage-01-identity-catalog-discovery.md](stage-01-identity-catalog-discovery.md) | Partial |
| 2 Intake and capacity | [stage-02-intake-capacity.md](stage-02-intake-capacity.md) | Partial |
| 3 Grading into florist a/b/c/cull | [stage-03-grading.md](stage-03-grading.md) | Partial (not done at the line) |
| 4 Cooling and packing quality preservation | [stage-04-cooling-packing.md](stage-04-cooling-packing.md) | Partial |
| 5 The bouquet value-added option | [stage-05-bouquet.md](stage-05-bouquet.md) | Present (sibling line) |
| 6 Caller-proof pricing at every outlet | [stage-06-caller-proof-pricing.md](stage-06-caller-proof-pricing.md) | Present |
| 7 Nightly decay and shelf life | [stage-07-nightly-decay.md](stage-07-nightly-decay.md) | Partial (parallel clocks) |
| 8 Labour, energy and packaging costs | [stage-08-labour-energy-packaging.md](stage-08-labour-energy-packaging.md) | Partial (labour unit) |
| 9 Observation and enabling tool | [stage-09-observation-enabling-tool.md](stage-09-observation-enabling-tool.md) | Partial (line gates no sale) |
| 10 NAV and resale | [stage-10-nav-resale.md](stage-10-nav-resale.md) | Partial |
| 11 Failure modes and recovery | [stage-11-failure-modes.md](stage-11-failure-modes.md) | Partial |
| 12 Profit, invariants and repeatability | [stage-12-profit-invariants.md](stage-12-profit-invariants.md) | Partial (economics) |

Other deliverables: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).

## Finding counts

| Severity | Count | Ids |
|---|---|---|
| Critical | 0 | - |
| High | 4 | FG-01, FG-02, FG-03, FG-04 |
| Medium | 6 | FG-05, FG-06, FG-07, FG-08, FG-09, FG-10 |
| Low | 4 | FG-11, FG-12, FG-13, FG-14 |

## Key source locations

- Bench: `src/farmbench/engine/postharvest.ts` (`POSTHARVEST_LINES` `:45-102`, `processHarvestLot` `:427-663`, `advancePostharvestNight` `:676-742`, `disposeExpiredGradedLot` `:745-824`).
- Value-added: `src/farmbench/engine/value-added-processing.ts` (`PROCESSING_LINES` `:56-197`, bouquet `:158-170`, `processValueAddedBatch` `:724-1019`, `advanceProcessingNight` `:1029-1138`, gates `:207-215`, `:444-470`, `:533-574`).
- Flower quality: `src/farmbench/engine/flower-quality.ts` (`flowerHarvestGrade` `:56-79`, `advanceFlowerQuality` `:153-207`, `persistedFlowerSaleGrade` `:240-255`), `flower-contract.ts` (grades `:33-39`, net weights `:57-62`), `flower-enterprise.ts` (`advanceFlowerEnterpriseNight` `:962-1017`).
- Cooler: `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS` (`:370`), `#flowerCoolingGate` (`:435-481`); `src/farmbench/tools/registry/storage.ts#holdFlowers` (`:1750-1800`).
- Night: `labor-system.ts:546-547`; `agronomy.ts:2148-2155` (`advanceStoredCropQuality`).
- Tools: `crop-animal-expansion.ts:70-200` (`build_postharvest_line`, `process_harvest_lot`, `get_postharvest_status`); `value-added-processing.ts` (144.2-146.3).
- NAV/invariants: `scoring.ts:824-831`, `invariants-extra.ts:941`, `:2137-2225`.
