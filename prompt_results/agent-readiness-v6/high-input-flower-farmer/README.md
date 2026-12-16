# High-input premium flower farmer — agent readiness audit (v6)

**Persona:** premium input-intensive flower grower: transplants, protected structure, tuned climate, irrigation/fertigation, bloom pollination, premium cuts, aggressive cooling, florist contracts.
**Verdict: Partially functional.** Technical support: transplants, protected cultivation, greenhouse climate, irrigation/fertigation, pollination, cutting, postharvest and florist specialty contracts are wired; flower cooling has no writable holding action and no flower NAV line. Economic result: not established (source-only, no authorized probe).

## Audit basis

- Standard ruleset, default opening, 365-day horizon; suggested `--seed 1` not probed (no dispatcher probe authorized).
- Docs: all non-test `lat.md` (structural pass), `lat.md/flowers.md` in full, targeted crops, crop-operations, spatial-realism/internals, precision-agronomy, marketing-channels, enterprise-economics, finance, tool-catalog/tool-plumbing/tool-domains, invariants, scoring; root `README.md`, `CHANGELOG.md`.
- Trace: `get_protected_structure_status`/`get_climate` → `raise_transplants`/`plant_transplants` → `build_protected_structure`/`manage_greenhouse` → `schedule_irrigation`/`schedule_fertigation` → hive siting → `harvest_field` → postharvest → `sell_direct`/specialty contract → NAV.

## Stages

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Transplants | fully functional | [stage-2-transplants.md](stage-2-transplants.md) |
| 3 | Protection and climate | fully functional | [stage-3-protection-and-climate.md](stage-3-protection-and-climate.md) |
| 4 | Irrigation and fertility | fully functional | [stage-4-irrigation-and-fertility.md](stage-4-irrigation-and-fertility.md) |
| 5 | Bloom pollination | fully functional | [stage-5-bloom-pollination.md](stage-5-bloom-pollination.md) |
| 6 | Premium cutting and grading | partially functional | [stage-6-premium-cutting-and-grading.md](stage-6-premium-cutting-and-grading.md) |
| 7 | Cooling and florist contracts | fully functional | [stage-7-cooling-and-florist-contracts.md](stage-7-cooling-and-florist-contracts.md) |
| 8 | Profit and payback | partially functional | [stage-8-profit-and-payback.md](stage-8-profit-and-payback.md) |

## Findings

| Id | Rank | Finding | Owner symbol |
|---|---|---|---|
| HI-1 | Medium | No flower-specific NAV line or bucket: premium structure, cooler and lot value ride shared buckets | `src/farmbench/engine/state/nav.ts#detailedNavSync`, `src/farmbench/engine/scoring.ts#scoreFarmRun` |
| HI-2 | Medium | The documented flower holding action does not exist; `hold_flowers` aliases `hold_produce`, which refuses ornamental lots | `src/farmbench/tools/registry/storage.ts#hold_produce`, `src/farmbench/engine/crop-quality.ts#produceHoldingProfileForCrop` |
| HI-3 | Low | The prompt's still-open AUD-02 note is stale: `floweringHeatGroup` routes both flower ids and `FLOWERING_HEAT_RULES` has both keys | `src/farmbench/engine/crop-zones.ts#floweringHeatGroup`, `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES` |
| HI-4 | Low | One postharvest graded shelf life for all crops, independent of cooler and crop | `src/farmbench/engine/postharvest.ts#POSTHARVEST_GRADED_SHELF_LIFE_DAYS` |

HI-05 (flower pollination), HI-06, HI-04 (flower transplants) and AUD-03 (`buyerStandingBlock`) are resolved. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
