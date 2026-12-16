# Minimum-input flower farmer — agent readiness audit (v6)

**Persona:** low-cost cut-flower min/maxer: cheap seed, direct seeding, no plugs/spray/fertilizer, hand cutting, lean holding, lower grade sold cheap.
**Verdict: Partially functional.** Technical support: the generic crop/harvest/postharvest/sale paths work for flower ids, and withholding inputs does reduce quality through the shared agronomy path; the lean path is not supported because harvest and holding still require a serviceable cooler. Economic result: not established (source-only, no authorized probe).

## Audit basis

- Standard ruleset, default opening, 365-day horizon; suggested `--seed 1` not probed (no dispatcher probe authorized).
- Docs: all non-test `lat.md` (structural pass), `lat.md/flowers.md` in full, targeted crops, crop-operations, machinery-labor, information-programs, marketing-channels, events-markets, finance, tool-catalog/tool-plumbing/tool-domains, scheduler, invariants, scoring, catalog-domains; root `README.md`, `CHANGELOG.md`.
- Trace: `get_input_market`/`get_field_status` → `order_input` → `plant_field` → no-spray tending → `harvest_field` → `process_harvest_lot` → `sell_direct`/`sell_product` → ledger/NAV.

## Stages

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Cheap establishment | fully functional | [stage-2-cheap-establishment.md](stage-2-cheap-establishment.md) |
| 3 | No-spray / no-fert tending | fully functional | [stage-3-no-spray-no-fert-tending.md](stage-3-no-spray-no-fert-tending.md) |
| 4 | Hand cutting | partially functional | [stage-4-hand-cutting.md](stage-4-hand-cutting.md) |
| 5 | Lean grading | partially functional | [stage-5-lean-grading.md](stage-5-lean-grading.md) |
| 6 | Frugal holding | not functional | [stage-6-frugal-holding.md](stage-6-frugal-holding.md) |
| 7 | Low-price direct sale | fully functional | [stage-7-low-price-direct-sale.md](stage-7-low-price-direct-sale.md) |
| 8 | Profit and repeatability | partially functional | [stage-8-profit-and-repeatability.md](stage-8-profit-and-repeatability.md) |

## Findings

| Id | Rank | Finding | Owner symbol |
|---|---|---|---|
| MI-1 | Critical | No cooler-free harvest/holding path: whole-field flower harvest is queued with `COOLING_REQUIRED` and holding refuses without a serviceable cooler | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate` |
| MI-2 | High | Zoned flower harvest bypasses the cooler gate that whole-field harvest enforces | `src/farmbench/engine/crop-zones.ts#harvestZone`, `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| MI-3 | Medium | No lean holding tier and no `holdingMode` write: `hold_produce` refuses ornamental lots, so no-cooler decay always uses the defaults (prior MI-05 half-resolved) | `src/farmbench/tools/registry/storage.ts#hold_produce`, `src/farmbench/engine/flower-quality.ts#advanceFlowerQuality` |
| MI-4 | Low | The prompt's note that AUD-02 has no flower heat branch is stale: `floweringHeatGroup` routes both flower ids and `FLOWERING_HEAT_RULES` has entries | `src/farmbench/engine/crop-zones.ts#floweringHeatGroup`, `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES` |
| MI-5 | Low | Postharvest graded shelf life is a single constant independent of cooler presence or crop | `src/farmbench/engine/postharvest.ts#POSTHARVEST_GRADED_SHELF_LIFE_DAYS` |

MI-04 (per-cut labour ledger), MI-06 (`flower_cull`), AUD-03 (`buyerStandingBlock`) and HI-04 (flower transplant ids) are resolved. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
