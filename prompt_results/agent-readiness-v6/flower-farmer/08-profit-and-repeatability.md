# Stage 8 — Profit and repeatability

Audit context: seed `--seed 1` (recorded; not probed), ruleset `realism_v1`, opening scenario `standard`, 40-acre `F-001` (two 20-acre zones), horizon 365 days / 1,460 ticks. Evidence class: `source-verified`.

Scope: reconcile seed/plugs, hand labour, cooling, spoilage, and bunch revenue into cash, inventory, and NAV; repeat a second planting-to-sale cycle and cross a year boundary, keeping technical support separate from economic viability.

## Verdict

**Partially functional (technical); economic viability not established.** The accounting seams are live and reconcile, the cut cycle survives the year boundary, and a second cycle is reachable; but the cooler bottleneck (FF-06) makes any realistic scale unreachable, and there is no flower-specific NAV line (FF-05).

## Evidence matrix

| Gate | Required | Public tool/action + schema | Registration / availability | Handler / engine mutation | Scheduler / Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Exact symbol | Evidence | Result |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Seed cost | seed/plug expense posted once | `order_input`, `plant_field` | `inputsToolEntries` | seed expense at planting bind (or order) | `runScheduler` | `inputOrders`/ledger | `get_input_market` | cash/seed expense | `engine/input-market.ts#placeInputOrder`, `scheduler/index.ts#runScheduler` | source-verified | Pass |
| Cut labour | per-cut labour in ledger | `get_flower_enterprise_budget` | — | `postFlowerCutLabour` (labour debit, cash credit) or owner/crew fallback | — | `flowerCutLabour.postings` | enterprise budget labour line | cash/labor | `engine/labor.ts#postFlowerCutLabour` | source-verified | Pass |
| Cooler cost | build + energy in ledger | `get_flower_enterprise_budget` | — | 400,000 c capital at build; nightly operating memo allocated to crops | Night | structure + memo postings | `flowerCooler` readout | cooler line in budget | `engine/infrastructure-assets.ts#buildFlowerCoolerStructure`; `engine/flower-enterprise.ts#flowerEnterpriseBudget` | source-verified | Pass |
| Spoilage and cull | spoilage/write-down once | `get_flower_enterprise_budget` | — | `advanceStoredCropQuality` (flower decay), `visit` disposal charge (`FLOWER_DISPOSAL_COST_CENTS_PER_BUNCH = 25`) | `agronomy`/`labor-system` Night | `lastFlowerDecayOrdinal`, `gradedSpoiled` | `flowerGrade`, expiry notices | inventory write-down, losses | `crop-quality.ts#advanceStoredCropQuality`; `flower-enterprise.ts#disposeFlowerLot` | source-verified | Pass |
| Revenue reconciliation | bunch revenue posted once | `get_flower_enterprise_budget` | — | `settleFloristDemand` / `sell_direct` cash + `crop_sales`, posting ids carried on the budget | — | `flowerDemand.settlements`; `marketSalePaths.directSales` | `flowerEnterprise` margin | cash/crop_sales | `engine/flower-enterprise.ts#flowerEnterpriseBudget` (808) | source-verified | Pass |
| Enterprise budget | per-crop cost stack + margin + cull share | `get_flower_enterprise_budget` | `diversificationToolEntries` order 136.5, phase `*` | aggregates ledger-settled bunch revenue and the per-crop labour/cooler/packing/cull-loss stack | — | reads ledger + seams | same values in `get_observation.flowerEnterprise` | — | `engine/flower-enterprise.ts#flowerEnterpriseObservation` (944) | source-verified | Pass |
| Navigation bucket | flower NAV distinguishable | `get_nav_breakdown` | — | `computeNav`/`navCore` has no flower bucket | — | — | — | flower rides inventory + growing-crop + structure buckets | `engine/scoring.ts#computeNav` (1141) — zero `flower` refs | source-verified | **Fail — FF-05** |
| NAV durability | one consistency authority | `get_nav_breakdown` | — | `computeNav` is the live authority; `detailedNavSync` has no caller | — | — | — | — | `engine/state/nav.ts#detailedNavSync` (95) | source-verified | **Fail — FF-11** |
| Second cycle | replant → cut → sell repeats | `plant_field` again | — | new stand and new `flowerCutting`; `harvestSummaries` keeps per-year rows (retention 4 years) | — | `harvestSummaries` | `get_field_status` | — | `engine/harvest-summary.ts#upsertHarvestSummary` | source-verified | Pass |
| Year boundary | cut allowance + history survive day 365 | `get_field_status` | — | `applyCropWorkOrderCompletion`/agronomy day-365 Night normalises `flowerCutting` with `flowerCutCycleForYear(year+1, 1)`; summary rows retained | Night | `flowerCutting.cycleStart*`, `cutsThisYear=0` | field status | — | `engine/crop-completion.ts` lines 1881–1905; `engine/phenology.ts#flowerCutCycleForYear` | source-verified | Pass |
| Invariants | cut ledger, summaries, graded lots validate | — | — | `assertStateInvariants` → `flowerCutLedgerError`; `assertHarvestSummaryState`; `assertHistoryAndGradedLots` | every transition | — | — | — | `engine/state/invariants.ts#assertStateInvariants`, `invariants-extra.ts#assertHistoryAndGradedLots` | source-verified | Pass |

## Trace notes

- Source-derived cost stack per acre per cycle: seed 45,000 seeds × 8 c = 360,000 c; hand-cut labour 48,000 c × 4 cuts = 192,000 c; cooler 400,000 c one-time plus ~900 c/day energy. Against 12,000 bunch/ac/year × 650 c = 7,800,000 c gross potential, the model is strongly positive *if* the harvest could be held and sold — which FF-06 blocks at any realistic scale.
- No runtime 365-day run was executed, so this source arithmetic is labelled `source-verified (arithmetic)` and is not an economic-viability finding.
- `flowerEnterpriseBudget` carries posting ids/provenance so the cost stack cites the ledger; the pool allocation across flower crops sums to the posted total.
- `lat.md/flower` documents no separate flower NAV bucket, matching FF-05.

