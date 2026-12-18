# Stage 6 — Settlement

**Run record.** seed = not run (source-only; no dispatcher probe authorized) · rulesetId = `realism_v1` · opening scenario = `standard` · horizon = 365 days (1,460 ticks). All claims below are **source-verified** unless labelled otherwise.

**Stage verdict: Fully functional.** Loss-adjusted yield, test weight/grade, cracked-grain dockage, lot quantity/value, fuel/wear/repair ledger and NAV are all persisted and consumed by sale outlets. Every applicable sale outlet routes through the shared `settledLotPriceCents`, so cracked-grain and header consequences reach cash; rock damage reaches cash via its own ledger posting. The single-writer stamp prevents a Night double count (V32-02). One low-severity drift remains: a shadowed Night combine-loss copy uses fraction units and a different loss model (`CSF-03`).

## Evidence matrix

| Gate | Status | Evidence (exact symbol) | Evidence class |
| --- | --- | --- | --- |
| Exposed | Pass | Sale tools (`markets`, `market-channels`, `markets-specialty`, `markets-tool-sell-spot`, `logistics`) each carry a closed schema; caller price keys are rejected/ignored (`tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS`, `REJECTED_PRICE_ARG_KEYS`). | source-verified |
| Reachable | Pass | A harvest lot `L-${order.id}` with positive quantity is required; unsellable/handling-class crops refused (`harvest.ts#808-816`); grade refusals pay zero (`market-sale-paths.ts#saleRefusalFor`, `CROP_QUALITY_REFUSED_CODE`). | source-verified |
| Executed | Pass | `applyHarvestCompletion` settles the lot (`crop-completion-harvest.ts#1407+`); sale outlets call `settledLotPriceCents` (`registry/markets.ts#807`, `market-channels.ts#1204`, `markets-specialty.ts#1266`, `markets-tool-sell-spot.ts#632`, `logistics.ts#1757`, `engine/markets.ts#874`). | source-verified |
| Effective | Pass | Lot quantity = `harvestedYieldPerAcre × acres × quality × (1−stoneDockage) × combineQuantityFactor × exposure − shatter` (#1421-1430); per-unit value = `base_price × settledValueFactor − dockageCentsPerUnit` (#1465-1469); header mismatch further cuts quantity/value (`harvest.ts#839-846,905-908`). | source-verified |
| Observable/recoverable | Pass | Harvest report carries `rotorLossPct`, `crackedGrainPct`, `dockageCentsPerBu`, test weight, grade, sprout/DON (#1470-1504); `get_inventory`/`get_nav_breakdown` expose settled lots. | source-verified |
| Settled/durable | Pass | `combineLossApplied: true` stamped at `crop-completion-harvest.ts#1433` and `crop-zones.ts#1408`; `hasCombineLossApplied` (`harvest.ts#42`) guards the Night copy at `machinery-system.ts#1570`; NAV counts `lot.valueCents` (`scoring.ts#771-773`) and machine resale (#780-781). | source-verified |
| Repeatable/economical | Pass | Ledger postings keyed by order id; caller-supplied grade/moisture/price cannot raise cash (`settledLotPriceCents` uses lot value as cost basis only, #694-708). | source-verified |

## Complete trace

- **Public tool / action + schema.** Spot/coop/direct/specialty/logistics sale tools; `harvest_field` (source of the lot); `get_inventory`, `get_nav_breakdown`.
- **Registration / availability predicate.** `TOOL_REGISTRY` (`tools/registry.ts`), `providerVisibleTools`, `exportToolSchemas`; sale tools phase-gated; `availableToolsForState` requires an existing lot.
- **Handler.** `harvestToInventory` (`engine/harvest.ts#808`) builds the canonical lot; sale handlers call `settledLotPriceCents` (`market-sale-paths.ts#476`) and post balanced cash/inventory/income entries.
- **Engine mutation.** `combineLossFromSettings` → `combineQuantityFactor` + `dockageCentsPerUnit` (`crop-completion-harvest.ts#1047-1071,1421-1469`); rock `repairs`/`cash` posting (#553-569); stone-damage condition write (#498-551); fuel/wear from `createMachinerySystem` (Stage 2).
- **Scheduler / Night caller.** `applyHarvestCompletion` invoked from work-order completion; Night `machinery-system.ts#1535-1582` combine-loss copy is skipped because the lot is stamped (#1570).
- **Persisted state / invariants.** `lot.valueCents`, `lot.quantity`, `lot.grade`, `lot.testWeight`, `lot.moisturePct`, `lot.harvestReport`, `lot.combineLossApplied`; unique lot id `L-${order.id}` validated by `assertStateInvariants` (`engine/state/invariants.ts`) and `invariants-foundation.ts`.
- **Observation / alert.** `harvestReport` fields; `readGrainLotQuality` exposes persisted test weight/grade; `get_nav_breakdown`, `get_inventory`.
- **Ledger / NAV settlement.** Single cash credit per sale at the engine quote (lot value is a cost basis, never a price claim above market: `settledLotPriceCents#694-708`); rock damage posts a separate `repairs`/`cash` pair; `computeNav` buckets inventory and machinery (`scoring.ts#771-781`).
- **Exact source symbols.** `harvestToInventory`, `settledLotPriceCents`, `lotQualityPricingInputs`, `saleRefusalFor`, `GRADE_DISCOUNTS`, `hasCombineLossApplied`, `combineLossAppliedOnOrder`, `computeNav`, `assertStateInvariants`, `applyHarvestCompletion`.

## CSF-03 detail (shadowed Night copy)

`engine/machinery-system.ts#1559-1582` computes `rawLoss = combineRotorLossPct(settings)` and `dockPct = crackedGrainDockPct(settings)` (`engine/machinery.ts#1724,1753`) and applies `quantity × (1−lossPct)` and `value × (1−lossPct) × (1−dockPct)`. Both helpers return **fractions (0..1)** despite their `Pct` names (`combineRotorLossPct` divides by 100 at #1749; `crackedGrainDockPct` caps at 4 then divides by 100 at #1768). The live authority `combineLossFromSettings` instead returns `rotorLossPct` in **percent points (0..25)**, `crackedGrainPct` in 0..0.5, and `dockageCentsPerBu` in **cents**. Thus two divergent unit/model authorities coexist: the Night copy's cracked dock is ≤4 % while the live path's dockage can be up to 25 % of price. The copy is currently **dead** because both lot creators stamp `combineLossApplied: true` (`crop-completion-harvest.ts#1433`, `crop-zones.ts#1408`) and the Night pass skips stamped lots (#1570 — V32-02). It is a latent drift/hazard, not a live loss.

**Not re-probed.** No sale or Night tick was executed; cash routing and the double-count guard are derived from current source and the `lat.md/finance.md`/`lat.md/crop-operations.md` maps.
