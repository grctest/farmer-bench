# Findings and fixes

Ranking: **Critical** = core-loop blocker, state corruption, harness crash or money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

All findings are **source-verified** unless noted. No runtime probe was authorized.

---

## HNY-07 - Critical - `sell_product` is hidden on an apiary-only farm

**Claim.** The only honey sale outlet disappears when the farm has colonies but no herd.
**Evidence.** `src/farmbench/tools/registry.ts:1041-1051` lists `sell_product` in `LIVESTOCK_ONLY_TOOLS`; `availableToolsForState` (`registry.ts:1058-1077`) admits it only for `hasDomain(state,'livestock')` or value-added inventory; `src/farmbench/engine/active-domains.ts:13-17` activates `apiary`/`bees` from colonies and `livestock` only from a non-empty herd.
**Fix.** In `src/farmbench/tools/registry.ts#availableToolsForState`, extend the final exception to `tool.name === 'sell_product' && (hasValueAddedInventory || hasDomain(state,'apiary'))` (or add an apiary-aware prerequisite predicate on the `sell_product` entry).
**Positive regression.** A state with `apiary.length > 0`, no herds and no processed inventory exposes `sell_product`; honey can be sold.
**Negative regression.** A state with no apiary, no herds and no processed inventory still hides it; `send_to_processing` and the other livestock-only tools stay hidden in an apiary-only state.

## HNY-08 - Critical - harvested honey lots are untraceable, so honey sales are refused

**Claim.** `harvest` mints a residue-tested product lot with no origin lineage; the sale path refuses it with `TRACEABILITY_INCOMPLETE`.
**Evidence.** Lot creation `src/farmbench/tools/livestock/registry-apiary-harvest.ts:373-390` (no `origin`, `seedLot`, `harvestReport`, `processedFromLotId`); honey is residue-tested `src/farmbench/engine/food-safety.ts:17-29`; `traceabilityComplete` requires one of those origin fields `food-safety.ts:432-455`; the refusal is `src/farmbench/tools/livestock/registry-livestock-sales.ts:759-771`. Tests must patch `origin` by hand: `tests/unit/runner/apiary-tools.test.ts:52-59`, `tests/unit/engine/apiary-hive-management.test.ts:62-78` (committed-artifact).
**Fix.** Stamp an origin on the lot in `harvestApiaryHoney` (e.g. `origin: { herdId: colonyId, day, yearIndex }` plus an apiary marker, or a `harvestReport` record) or exempt `honey_extracted` from the generic check in `sellLivestockProduct` because `apiarySaleBlocked`/`honeyTradeBlocked` already own its withdrawal and residue lineage.
**Positive regression.** Establish → harvest in Evening → `sell_product {product:'honey_extracted', qty: N}` returns `OK` with no test-only state patch.
**Negative regression.** A honey lot with an unresolved residue or an active withdrawal is still refused; a lot of another residue-tested product with no origin is still refused.

## HNY-09 - High - split-recovery gate can never fire

**Claim.** `splitGate` advertises "colony is inside split recovery", but nothing ever writes `lastSplitTick`.
**Evidence.** `src/farmbench/engine/apiary-gates.ts:16-20` declares `lastSplitTick`; `apiary-gates.ts:119-121` reads it; a repository-wide grep finds no other reference (source-verified). `manageBeesSplit` (`registry-livestock-bees-actions.ts:977-1218`) never stamps it.
**Fix.** In `manageBeesSplit`, set `lastSplitTick: splitRecoveryUntilTick(state.clock.ticks, rules.requeening_recovery_days)` on the parent (and daughter) before returning, importing `splitRecoveryUntilTick` from `apiary-gates.ts`.
**Positive regression.** A ready colony split once is immediately blocked from a second split with the recovery blocker; the observation's `splitReady` is false for the same window.
**Negative regression.** After the recovery ticks elapse, a qualifying colony can split again; an unrelated colony is unaffected.

## HNY-10 - High - pollination settlement never claws back an excess deposit

**Claim.** A delivered contract worth less than the 25% advance keeps the difference.
**Evidence.** `src/farmbench/engine/bees.ts:1815-1818` computes `nightPayableCents = Math.max(0, settlementCents - depositAppliedCents)`; the invariant only recomputes `settlementCents` (`src/farmbench/engine/state/invariants-livestock.ts:822-847`). The deposit is `fee × colonyIds × 0.25` (`registry-apiary-contracts.ts:467-469`).
**Fix.** In `bees.ts#createApiarySystem`, when `settlementCents < depositAppliedCents`, post a balanced reversal of the excess (`custom_work` debit / `cash` credit) under a once-key derived from `pollinationSettlementOnceKey`, and record it on the contract for the invariant to re-derive.
**Positive regression.** A 10-hive contract delivering one low-factor hive settles `settlementCents` net of the deposit, not the deposit.
**Negative regression.** A fully delivered contract still pays the remaining balance once; replaying the Night posts nothing twice.

## HNY-11 - High - pollination cash has no paying counterparty

**Claim.** Accepting and settling a pollination contract posts cash and income with no other party or crop-enterprise expense in state.
**Evidence.** `registry-apiary-contracts.ts:520-540` posts `cash` debit / `custom_work` credit; `bees.ts:1912-1951` posts the remaining settlement the same way for `rent-out`; offers are generated from the farm's own fields (`registry-apiary-contracts.ts:71-135`).
**Fix.** Either model an external grower counterparty and post its payable leg, or post the matching crop-enterprise expense when the contracted field belongs to the farm; do not credit `custom_work` without a contra party.
**Positive regression.** Accepting one contract leaves total farm cash unchanged except a modelled counterparty payment; the ledger shows both legs.
**Negative regression.** A booking-only contract cannot yield net cash above zero after the deposit reversal (HNY-10).

## HNY-12 - Medium - watering can reduce the effective water reserve

**Claim.** `water` tops up from `waterL ?? 0` while consumption treats unset as 4 L.
**Evidence.** `registry-livestock-bees-actions.ts:525` vs `src/farmbench/engine/bees.ts:128-138` (`COLONY_WATER_DEFAULT_L` = 4).
**Fix.** Use `(colony.colony.waterL ?? COLONY_WATER_DEFAULT_L) + quantityL` in `manageBeesWater`, capped at `maxWaterL`.
**Positive regression.** Watering a never-watered colony by 1 L yields 5 L effective and clears the stress alert.
**Negative regression.** The 300 L cap and the idempotency key still hold; an inactive colony is still refused.

## HNY-13 - Medium - one paid clean-store action removes twice its advertised smoke taint

**Evidence.** `registry-livestock-bees-actions.ts:1501-1511` subtracts 25 and stamps `smokeTaintMitigationPct: 25`; `src/farmbench/engine/bees-winter-storage.ts:90-93` subtracts the same 25 on the next tick; `bees.ts:1538-1540` then clears the marker.
**Fix.** In `manageBeesCleanStorage`, either only stamp the mitigation (let the tick subtract once) or subtract and do not stamp; `SMOKE_TAINT_MITIGATION_PCT` stays the single constant.
**Positive regression.** Cleaning a 60% tainted colony leaves 35% after one tick.
**Negative regression.** A second clean action still costs 1,200c and removes another 25; a clean colony is unchanged.

## HNY-14 - Medium - storage charges repeat per call and oversupply never reaches a lot (supersedes HNY-06's remaining economics)

**Claim.** `storage` debits the full carryover cost on every call with no once-key, and the oversupply discount is computed but never persisted.
**Evidence.** `src/farmbench/tools/livestock/registry-livestock-bees-storage.ts:55-108`; `src/farmbench/engine/specialty-contracts.ts:88-119` (`withHoneyOversupplyOnLot` has no caller outside its module); `honeyOversupplyDiscountForSale` is only read by `markets-specialty.ts:1383`.
**Note on HNY-06.** The caller-input revaluation (`moisturePct`, `purity`, `tempC`, `humidity`, `days`) described in the prior report is **not reproduced** on current source: the handler reads persisted colony fields and echoes those keys in `ignoredArgs`, and returns `revaluedLots: 0`. HNY-14 is the remaining storage economics defect.
**Fix.** Key the storage charge once per colony/phase (or per lot/week) in `manageBeesStorage`, and call `withHoneyOversupplyOnLot` when the storage outcome is computed so the sale path honours it.
**Positive regression.** Calling `storage` twice in one phase charges once; a discounted lot settles the persisted discount at sale.
**Negative regression.** A new week still charges; a lot without oversupply terms settles at full price.

## HNY-15 - Medium - buyer-standing readout prices a quote from caller-overridden counters

**Evidence.** `registry-livestock-bees-actions.ts:1643-1668`: overrides are merged into `counters`, `settledStanding = buyerStanding(counters)`, `effective = settledStanding`, and `standingAdjustedQuoteCents` uses `effective` while the response says caller counters are "never used for pricing".
**Fix.** Compute `settledStanding` from the persisted counters only and return overrides under a separate advisory field.
**Positive regression.** Passing `missedContracts: 5, residueViolations: 3` leaves band and quote identical to the persisted read.
**Negative regression.** Real settled contracts and residue history still move the band.

## HNY-16 - Medium - booking-only pollination settlements count as delivered contracts in buyer standing

**Evidence.** `src/farmbench/engine/specialty-contracts.ts:140-148` counts every `settled` contract; `bees.ts:1788-1853` settles no-delivery contracts with `settlementKind:'booking'` and `pollinationDelivered:false`.
**Fix.** Count only contracts with `pollinationDelivered === true` or `settlementKind === 'delivery'` as delivered.
**Positive regression.** A booking-only season leaves `deliveredContracts` unchanged.
**Negative regression.** A delivered contract still raises standing once.

## HNY-17 - Medium - `manage_bees` description omits most routable actions

**Evidence.** `src/farmbench/tools/livestock/apiary.ts:50-52` names inspect, establish, place, split, feed, treat, requeen, harvest, clean_storage, grade and contract actions, while `manageBeesCore` also routes `water`, `reposition`, `plan_move`, `stand_upkeep`, `storage`/`dry_storage`, `forage`/`forage_report`, `standing`/`buyer_standing`, `extraction`/`extraction_plan`, `sell_hive` and `dispose_colony` (`registry-livestock-bees.ts:208-272`; `registry-apiary-upkeep.ts:158-256`).
**Fix.** Enumerate every action (and alias) in the description, or split into focused tools; keep `lat.md/tool-domains.md` in step.
**Positive regression.** A description-driven agent can discover `plan_move`, `stand_upkeep` and `storage`.
**Negative regression.** No action is advertised that the handler does not route.

## HNY-24 - Medium - one colony's residue or sickness prices every honey lot

**Evidence.** `registry-apiary-harvest.ts:237-288` grades over all live non-rented colonies; `registry-livestock-sales.ts:233-250` takes the worst across the whole apiary; `food-safety.ts:1024-1039` blocks every honey sale while any colony is in withdrawal.
**Fix.** Scope grade and holds to the lots' source colony ids (stamp `colonyId` on the lot) and aggregate only those colonies at sale.
**Positive regression.** A clean colony's lot sells at its own grade while a sick colony's lot is held.
**Negative regression.** A residue-flagged colony still blocks its own honey and cannot clear without HNY-25's path.

## HNY-25 - Medium - residue clearance is satisfiable by harvesting instead of disposing

**Evidence.** `src/farmbench/engine/food-safety.ts:1060` treats `entry.colony.honeyKg <= 0` as disposed; harvesting moves the contaminated honey into a processing-grade lot (`registry-apiary-harvest.ts:297-357`) and the flag can then be cleared (`food-safety-residue-lab.ts:459-491`).
**Fix.** Require a persisted passing residue test or a zero-value disposal of the honey lot (not merely an empty hive) in `clearApiaryResidueViolation`.
**Positive regression.** Clearing requires `run_residue_test` pass or a posted disposal.
**Negative regression.** Harvesting alone leaves the block in place.

## HNY-18 - Low - caller `labourRateCentsPerHour` prices hive moves and is not in the provider schema

**Evidence.** `registry-livestock-bees-actions.ts:153-157,1301-1305`; `src/farmbench/engine/apiary-quality.ts:687-704` clamps at 0; the key is absent from the generated `manage_bees` schema (`src/farmbench/tools/input-schema-fallbacks.json`).
**Fix.** Derive the rate from `loadedWageCentsPerHour()` (as `apiaryExtractionLabour` does) and echo a caller rate as ignored.
**Positive regression.** A move always costs at least the 0.5 h engine rate.
**Negative regression.** A caller rate of 0 cannot zero the cost.

## HNY-19 - Low - `sell_honey`/`sell`/`trade` fall through; `harvest sell:true` is ignored

**Evidence.** `src/farmbench/tools/livestock/apiary.ts:28-37` checks `honeyTradeBlocked` then calls `manageBees`; `registry-livestock-bees.ts:273-275` returns `VALIDATION_ERROR`. `harvestApiaryHoney` never reads `sell`.
**Fix.** Route the verbs to `sell_product` semantics or reject with an explicit `enablingTool: sell_product`; drop or implement `sell`.
**Positive regression.** Each accepted verb either sells or names the real sale tool.
**Negative regression.** A held lot still refuses.

## HNY-20 - Low - forced-treatment condemnation credits a `inventory` asset it never booked

**Evidence.** `registry-livestock-bees-actions.ts:781-798` posts `losses` debit / `inventory` credit while the honey sits on the colony (`valueCents` excludes honey).
**Fix.** Post against the apiary/honey book account, or first book the condemned honey as a zero-value lot then dispose it.
**Positive regression.** The inventory account stays equal to the lot book values.
**Negative regression.** The loss is still charged once.

## HNY-21 - Low - `miteDynamics.predictedThresholdDay` is always `null`

**Evidence.** `src/farmbench/engine/observe-views.ts:4463-4471`; `src/farmbench/tools/registry/foundation.ts:876-884`.
**Fix.** Derive it from `daily_mite_growth × varroaGrowthFactor` and the 0.5 gate, or remove the field.
**Positive regression.** A high mite load publishes a day; a low load publishes `null`.

## HNY-22 - Low - treatment-window threshold disagrees between readouts

**Evidence.** `foundation.ts:879-882` uses `miteLevel > 0.3`; `observe-views.ts:4466-4469` uses `WINTER_RISK_MITE_THRESHOLD` (0.25).
**Fix.** Share one published constant.
**Positive regression.** Both readouts open the window at the same mite level.

## HNY-23 - Low - `place` accepts a `siteKind` unrelated to `site`

**Evidence.** `registry-livestock-bees-actions.ts:114-134,207-225` writes the briefing seam as given; `reposition` forces `siteKind: site` (`1258-1263`).
**Fix.** In `manageBeesPlace`, force `siteKind` to the chosen `site` (or reject a mismatch).
**Positive regression.** `site=near_bloom` always yields the near-bloom siting assessment.
**Negative regression.** A contracted colony still needs a stand plan.

---

## Open evidence gap

- **HNY-01 (High, economic, still open):** no fixed-seed apiary-only margin exists. The only apiary artifacts are two seed-3 single-seam lens counterfactuals (`docs/reference/scripted-year-baseline.json` entries 34 and 74; committed-artifact). A 365-day apiary-only driver that establishes, manages, harvests and sells is the missing evidence; with HNY-07/HNY-08 unfixed it cannot currently produce honey revenue.

## Re-verified as resolved (from the scenario notes)

- HNY-02: `manageBeesExtraction` is read-only with `mintsLot:false` and `enablingTool:'manage_bees action=harvest'`; harvest is Evening-gated (`registry-livestock-bees-actions.ts:1435-1473`; `registry-apiary-harvest.ts:68-74`).
- HNY-03: `grade`/`honey_grade` and `standing`/`buyer_standing` aliases route (`registry-livestock-bees.ts:254-270`).
- HNY-04: `choreCapacityBound`/`maxColonies` are published (`foundation.ts:868`; `registry-livestock-bees.ts:90-102`).
- HNY-05: `inspect_contracts` returns contracts with `settlementKind` (`registry-apiary-contracts.ts:219-225`).
