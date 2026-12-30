# Consequence audit — honey bees

Source-derived consequence audit for `prompts/consequences/animals/09-honey-bees.md`, re-derived from the current `src/` and `lat.md/` trees. No tests, lint, typecheck, `lat check`, full checks, live providers, or fixed-seed runtime probes were run.

## Scope

Catalog entity `bees` (`src/farmbench/catalog/data/animals/animals.json`): housing `apiary`, feed `sugar-syrup`, products `honey_extracted` and `pollination`, cap `30` colonies (`apiary.json` `max_colonies`). Colonies are persisted `B-<n>` ids allocated by `allocateColonyId`; the opening state seeds `apiary: []` (`src/farmbench/engine/scenario.ts:784`), so every colony is established via `manage_bees action=establish` (`hive_value_cents` 25000). Supply ids are `sugar-syrup` (kg), `mite-treatment` (colony-treatment), `requeening` (colony), `colony-split` (colony) in `src/farmbench/catalog/data/products/bee_supply.json`. Strictly coupled surfaces — pollination-dependent crops, spray work orders (`spray_field`), neighbour beekeepers/stock, honey buyers and the shared ledger — are treated only as coupling paths.

## Run identity

| Field | Audit setting |
|---|---|
| Seed | `1`; repeat seeds `2`/`3` for replay review (`uniform` streams `apiary` / `spray_drift` / `winter_loss`) |
| Ruleset | `standard` (single resolved mode `realism_v1`, `resolveRunConfig`) |
| Opening scenario | `buildStartingState` with empty `apiary: []`; establish one colony (`B-001`) |
| Observability / detail | `full` / `herd` (apiary system runs every tick when the apiary catalog loads) |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days; 730 days for winter survival / carry-over; `realism_v1` where bloom/weather seams matter |

## Evidence classes

| Class | Use |
|---|---|
| `source-verified` | File/symbol/caller/persistence claims, read directly from current `src/` and `lat.md/` |
| `committed-artifact` | Catalog constants: `apiary.json` (seed 0.1, health 80, population 20000, 42-day treatment, 14-day withdrawal, 0.175 queen failure, 0.075 weekly queenless loss, 25-day requeening recovery, 0.1 drift probability, 5-point drift loss), `animals.json`, `bee_supply.json`, `CALIBRATED_APIARY` (60 lb/hive winter reserve, 25-35% winter loss band) |
| `runtime-probed` | None. Runtime behavior was not re-probed |
| `historical` | Prior `prompt_results/` text only; itemised under `findings-and-fixes.md#resolved-since-prior-audit` |

## Verdict

**Overall: Partially functional.**

- **Technical support: Partially functional.** The daily colony tick (`createApiarySystem`), mite gate (`MITE_HEALTH_DEBIT_THRESHOLD` 0.5, `MITE_HEALTH_DEBIT_PER_TICK` 0.5), Varroa seasonality/treatment window, water, forage-dearth grace, queen failure/requeening recovery, smoke taint and storage grade, winter deficit/ration and winter loss, the `manage_bees` router (establish/place/reposition/feed/water/treat/requeen/split/harvest/storage/clean_storage/grade/standing/plan_move/stand_upkeep/dispose_colony/sell_hive/contracts), `get_apiary_quality`, `get_bee_treatment_guard`, `apiaryAlerts` and `apiaryStorageAlerts` are present and wired. The persistent gaps are: paid `rent-out` pollination income is unreachable (F-01), the harvested oversupply discount is never applied by `sell_product` (F-02), the neighbour honey outlet ignores grade/buyer standing (F-03), baseline +1 health/tick masks dearth/water/siting (F-04), drift never taints honey (F-05), ambient moisture/purity are computed then dropped (F-06), a near-dead colony fulfils a contract (F-07), and there is no apiary fire/spill/breakdown model (F-08/F-09).
- **Economic result: Partially functional, source-derived only (not runtime-probed).** Feed (120c/kg), mite treatment (800c/dose), requeening (4500c), split (6000c), water (2c/L), reposition (`repositionCost`), extraction labour (`apiaryExtractionLabour`), storage carryover (`honey-carryover:{year}:{week}` once-key) and winter loss write-offs all post real balanced ledger entries; honey sales apply persisted grade, buyer-standing bands and a channel cap. Because F-01 removes pollination fee income and F-02/F-03 leak the honey discount and grade across outlets, the apiary cannot reliably realize the published apiary economics (`surplusHoneyRevenueCentsPerHive`, `CALIBRATED_APIARY.pollinationContractCentsPerHive`).

## Findings summary

| Severity | Id | Finding |
|---|---|---|
| High | F-01 | Paid pollination (`rent-out`) fee path unreachable: `accept_contract` requires a farm field and `pollinationContractIsInternal` is always true → `direction:'internal'`, zero fee deposit and zero settlement |
| High | F-02 | Harvested oversupply discount (`honeyOversupplyDiscountCents`) stamped on the lot is never applied by `sellLivestockProduct` |
| High | F-03 | Neighbour honey trade and donation pricing bypass honey grade, buyer standing and channel cap |
| Medium | F-04 | `updateColony` restores +1 health/tick at or below the mite gate, out-weighing dearth/water/siting debits |
| Medium | F-05 | Pesticide drift reduces colony health but never taints honey or downgrades/refuses the lot |
| Medium | F-06 | `settleApiaryWinterAndStorage` moisture/purity returns are not persisted by `createApiarySystem` |
| Medium | F-07 | Pollination delivery gate is `population > 0 && healthPct > 0`, so a near-dead colony earns full credit |
| Medium | F-08 | No apiary fire, spill or structural/ventilation breakdown consequence path |
| Medium | F-09 | `retire_enterprise target=apiary` writes invalid settled contracts and drops apiary book value with no write-off |
| Medium | F-10 | No colony-to-colony Varroa transmission path |
| Low | F-11 | `manage_bees action=place` treats any supplied briefing seam as a planned move, skipping plan stress/cost |
| Low | F-12 | Observation gaps: several `apiaryAlerts` conditions omit `enablingTool`; no winter-risk alert; `deriveWinterRisk` `springSurvivors <= 0` term is unreachable |
| Low | F-13 | Direct-charge bee chores post no labour cost except the >8-per-phase overtime key |
| Low | F-14 | `sell_product` is hidden again once the apiary is empty (`hasDomain(state,'apiary')` false), stranding a remaining honey lot when no livestock exists |

## Coverage caveats

- No runtime probe: no claim is made about observed execution on seeds 1/2/3 or 730-day carry-over. It was not authorized.
- All causal chains are source-derived from current callers and persisted state; ledger amounts are computed from the published constants, not from an executed run.
- Stale prompt anchors confirmed absent in current source: `deriveSplitReady` (actual: `apiary-gates.ts#splitGate`) and `HIVE_SITE_CONSTRAINTS` (actual: `foundation-seams.ts#HIVE_SITE_KINDS`).
