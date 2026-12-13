# Honey bees (`bees`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/animals-09-honey-bees.md`
Rules: `prompt_results/_rerun/RULES.md` (source-only, no full test suite, no runtime probe).
Evidence base: **source-only**. No fixed-seed year was run; no public-dispatcher probe; no live model provider.
Ruleset/horizon if a run is later executed: `realism_v1`, seed 1, 365-day horizon.

## Overall verdict

**Partially functional.**

- **Technical support: partially functional.** Identity, catalog, apiary-only acquisition, the daily colony tick, varroa/treatment/withdrawal, splits/requeening, honey grading, pollination yield, contracts, winter loss and NAV are all implemented and wired. The loop has real defects: the wildflower bloom calendar is mapped onto the wrong day basis (HB-01), contract settlement under-pays delivered service (HB-02), the booking-deposit cash gate contradicts its ledger posting (HB-03), calendar-fallback contracts cannot deliver (HB-04), split recovery is unwritable (HB-05), and chores do not consume labour hours (HB-06).
- **Economic result: not established.** No fixed-seed 365-day apiary was run. Source arithmetic (catalog rates, 20,000 starting population, one mortality-only population path, 0.08 kg/day nectar, 15 kg winter ration, 30% winter loss) puts honey surplus near the winter reserve, so pollination fees and hive survival carry the enterprise. That is arithmetic, not a profitability proof.

Findings: 16 active (1 High, 5 Medium, 10 Low) - see [findings-and-fixes.md](findings-and-fixes.md).
Method, evidence labels and what was not re-probed: [verification.md](verification.md).

## Stage documents

| Stage | Document |
|---|---|
| 1. Identity, catalog and acquisition | [stage-01-identity-acquisition.md](stage-01-identity-acquisition.md) |
| 2. Apiary siting and housing | [stage-02-siting-housing.md](stage-02-siting-housing.md) |
| 3. Ration and nutrition | [stage-03-ration-nutrition.md](stage-03-ration-nutrition.md) |
| 4. Weather and foraging | [stage-04-weather-foraging.md](stage-04-weather-foraging.md) |
| 5. Health and biosecurity | [stage-05-health-biosecurity.md](stage-05-health-biosecurity.md) |
| 6. Lifecycle and seasonal timing | [stage-06-lifecycle-timing.md](stage-06-lifecycle-timing.md) |
| 7. Daily chores | [stage-07-daily-chores.md](stage-07-daily-chores.md) |
| 8. Products and quality grading | [stage-08-products-grading.md](stage-08-products-grading.md) |
| 9. Pollination contracts and crop sensitivity | [stage-09-pollination-contracts.md](stage-09-pollination-contracts.md) |
| 10. Harvest, sale, cull and price by grade | [stage-10-harvest-sell-cull.md](stage-10-harvest-sell-cull.md) |
| 11. Byproducts and hive value | [stage-11-byproducts-hive-value.md](stage-11-byproducts-hive-value.md) |
| 12. Death, disposal and disease failure | [stage-12-death-disposal.md](stage-12-death-disposal.md) |
| 13. Profit, invariants and repeatability | [stage-13-profit-invariants-repeatability.md](stage-13-profit-invariants-repeatability.md) |

## Key entry points

- `manage_bees` (domain `apiary`) - `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries`
- `get_bee_treatment_guard` (domain `bees`) - `src/farmbench/tools/livestock/bees.ts#beesToolEntries`
- Daily system - `src/farmbench/engine/bees.ts#createApiarySystem` (slot `apiary`, after `agronomy` in `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`)
- Catalog - `src/farmbench/catalog/data/apiary/apiary.json` (30 colonies, 25,000c/hive)
