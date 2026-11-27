# Findings and fixes — flower enterprise budget

## FBE-01 — Prompt premise is stale: the flower enterprise is implemented

**Severity: High (audit-input drift, not a code defect). Class: source-verified.**

The prompt asserts "current source has no flower enterprise, no bunch revenue and no per-cut flower cost stack." Current source contradicts this: `catalog/data/crops/cut_flowers.json` and `sunflower_flowers.json` carry `category:'flowers'`, `yield_ceiling.unit:'bunch/ac'`, `base_price.unit:'bunch'`; `engine/flower-contract.ts#FLOWER_CROP_IDS/FLOWER_GRADES/FLOWER_SALE_UNIT` (`3-38`), `#flowerHarvestReady` (`130-142`) and `#createFlowerCuttingState` (`162-185`) define the closed two-crop repeat-cut enterprise; `engine/flower-quality.ts` grades and decays lots; `catalog/data/markets/markets.json:89-117` publishes `florist_direct` and `flower_cull` bunch channels; `tools/registry/market-channels.ts:463-532` enforces unit/grade gates. `CHANGELOG.md:7` records the feature landing. Recording "no enterprise" as a Critical code finding would be false.

- **Exact fix**: update the audit prompt's premise to "the enterprise exists but its bottom-line budget is not integrated"; keep the Critical/High bar for the genuinely missing seams below.
- **Positive regression**: assert both flower crop ids are in `FLOWER_CROP_IDS` and their catalog price unit is `bunch`; assert a graded bunch lot settles via `sell_direct`.
- **Negative regression**: assert oilseed `sunflower` remains `lb` and is refused by florist channels.

## FBE-02 — No integrated per-cut flower enterprise budget result

**Severity: High. Class: source-verified.**

`catalog/economics.ts#cropEconomicIndicators:167-200` produces a *catalog paper* gross/seed/nitrogen margin, and `grossRevenueCentsPerAcre` (`61-80`) yields 78,000,000¢/ac for `cut_flowers` (12,000 × 650) and 48,600,000¢/ac for `sunflower_flowers` (5,400 × 900). These are ceiling×price illustrations, not realised per-cut cash minus costs. No tool, engine helper or persisted record computes `flower_enterprise_budget` from four cuts, per-cut costs and demand-capped sales.

- **Exact fix**: add `engine/flower-enterprise.ts` with `flowerEnterpriseBudget(state, cropId, yearIndex)` summing per-cut graded revenue from `settledLotPriceCents` and per-cut costs from a new accumulator (FBE-04), then expose it through `tools/registry/quotes.ts#getFlowerEnterpriseBudget` with `phase:'*'`, `readOnly:true`.
- **Positive regression**: four cuts of `cut_flowers` with known sales/costs reconcile to the published net margin exactly once.
- **Negative regression**: a cull lot or unsold bunch cannot be counted as florist_a revenue or zero-cost.

## FBE-03 — Margin invisible to the agent

**Severity: High. Class: source-verified.**

`engine/observe.ts#buildObservation` contains no flower revenue, cost, cull-share, demand-headroom or margin field (grep for `flower|bunch|florist` yields only `floweringHotDays`, a weather field). An agent cannot manage the enterprise bottom line from its observation stream; `get_field_budget` is a caller-authored plan, not a result.

- **Exact fix**: add a `flowerEnterprise` observation view sourced from FBE-02 plus the florist capacity counter (`market-channels.ts:712-724`) and cull share; include `enablingTool` hints (`hold_flowers`, `sell_direct`).
- **Positive regression**: after a cut sale, observation shows revenue, costs, cull share, headroom and net margin that match the ledger.
- **Negative regression**: before any sale, all revenue fields are zero and costs reflect posted expenses only.

## FBE-04 — No per-cut cost posting for labour, cutter hire, cooler, packing or cull

**Severity: Medium. Class: source-verified.**

Generic mechanics are live (`labor-system.ts#dailyLaborCycle`, `labor.ts#settleWorkerPay`, `equipment-acquisition.ts#leaseMachineCostCents`, `storage.ts#hold_flowers:1028-1126`, `flower-quality.ts#advanceFlowerQuality`, `value-added-processing.ts#processValueAddedBatch`), but none writes a flower-cut cost line. A cut's actual crew hours, hire, cooler nights and cull loss cannot be attributed to that cut for a margin calculation; the prompt's "waived cooler/packaging cost" guard is therefore untestable.

- **Exact fix**: extend `flower-contract.ts#FlowerCuttingState` with a bounded `cutCosts` map keyed by `cropId:yearIndex:cut`, written once in `engine/crop-completion.ts` harvest completion from the bound work order's hours/machine id and the held lot's cooler days; post a single balanced ledger line per cost category.
- **Positive regression**: a cut with 4 crew-hours and 3 cooler nights shows those costs exactly once in the enterprise budget.
- **Negative regression**: a work order that never binds resources posts no labour cost and the cut remains queued with `activate_work_order`.

## FBE-05 — No flower cooler/grading asset in NAV

**Severity: Medium. Class: source-verified.**

`infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS:134-147` has no flower cooler or grading-line kind; `infrastructure-service.ts#infrastructureRegistrationCostCents:72-80` has no basis for one. `scoring.ts#computeDetailedNav:557-565` prices registered infrastructure assets once, so a flower cooler contributes nothing to NAV unless it is represented among generic `state.structures` (which carry a resale basis but no enterprise link).

- **Exact fix**: if the cooler/grading line is owned, add a kind to `INFRASTRUCTURE_ASSET_KINDS`, a registration cost basis in `infrastructureRegistrationCostCents`, and a service derate in `INFRASTRUCTURE_SERVICE_DERATES` (`infrastructure-service.ts:147-162`); otherwise document that capacity is rented and excluded from NAV.
- **Positive regression**: a registered cooler contributes its condition-scaled basis exactly once to `computeDetailedNav`.
- **Negative regression**: a failed cooler reduces its NAV bucket once and restoration returns it once, with no resale-proceeds double count.

## Verified capabilities (no finding)

Two distinct flower crops with bunch units and catalog rows; persisted cut counter/windows (`flower-contract.ts`); florist grade ladder with increasing discounts; caller-proof graded settlement (`market-sale-paths.ts#settledLotPriceCents`); bushel-only rejection (`#bushelOnlyLotBlock`); 2,400 bunch/day florist capacity (`market-channels.ts:712-724`); lien gate at flower outlets (`market-channels.ts:593`); ledger/NAV durability. All **source-verified**, not runtime-probed.
