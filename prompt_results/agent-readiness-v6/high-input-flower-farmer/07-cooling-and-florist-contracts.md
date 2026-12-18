# Stage 7 — Cooling and florist contracts (cold chain, standing contracts, delivery windows, one-time settlement)

**Stage verdict: partially functional** (`FL-02` Medium).

Recorded frame: seed `1` (not exercised), `realism_v1`, opening `F-001` 40 acres / `10_000_000` cents, horizon 365 days. Evidence classes are **source-verified** unless marked **historical**. Runtime behavior was **not re-probed**.

## Complete trace

| Gate | Current reality | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | `sell_direct`, `sign_specialty_contract`, `file_specialty_document`, `settle_specialty_contract`, `settle_florist_demand`, `get_market_standing` and `build_structure(flower_cooler)` are single registered entries; `hold_flowers` is a dispatched action of `manage_storage` rather than a standalone tool name. `settle_specialty_contract` carries a closed `inputSchema` via `schemaWithExtraArgs`. No placeholder/shadow. | `tools/registry/market-channels.ts#marketChannelsToolEntries` (442, 471), `#directSalePriceCents` (1192); `tools/registry/markets-specialty.ts#specialtyMarketToolEntries` (368, 556, 807); `tools/registry/diversification.ts` (600); `tools/registry/storage.ts#holdFlowers` (1758, action dispatched at 2391); `tools/registry/structures.ts#structuresToolEntries` | source-verified |
| Reachable | Cooling gate requires a serviceable flower cooler (`COOLING_REQUIRED` with `build_structure`/`repair_structure` enabling) and capacity (`COOLER_FULL`). A recurring florist buyer receives only its published slots (`markets-specialty.ts` 421); documents must be filed before settlement (`enablingTool: file_specialty_document`, 575); held bunches are required for `settle_florist_demand`. | `engine/infrastructure-assets.ts#flowerCoolingGate` (435), `#flowerCoolerCapacityGate` (506); `tools/registry/markets-specialty.ts` (421, 575, 1086); `tools/registry/diversification.ts` (632) | source-verified |
| Executed | Dispatcher invokes handlers; `settleFloristDemand`, `sellSpotLot`/direct sale, and specialty `contractSettlementCents` are called directly. Night `settleDueCollections` collects receivables (`marketing-contracts.ts` 1040); `get_market_standing` reads the buyer-standing authority. | `runner/dispatcher.ts#invokeTool`; `engine/flower-enterprise.ts#settleFloristDemand` (470); `engine/specialty-contracts.ts#contractSettlementCents`; `engine/marketing-contracts.ts#settleDueCollections` (323, 1040) | source-verified |
| Effective | `persistedFlowerSaleGrade` floors every outlet to the stamped/snapshotted florist grade; `settledLotPriceCents` is the engine quote authority and the booked lot value is only a cost basis (cannot exceed quote). Caller price/grade/headroom/capacity keys are echoed in `ignoredArgs` (`diversification.ts` 619–625; `markets-specialty.ts` 1320–1373). `sell_direct` prices with `directSalePriceCents` using standing (market-channels.ts 1192–1197). One-time key `${yearIndex}:${cropId}:${day}` prevents double florist settlement; `buyerStandingBlock` structurally refuses a blacklisted buyer at the standing-aware outlets. | `engine/flower-quality.ts#persistedFlowerSaleGrade`; `engine/market-sale-paths.ts#settledLotPriceCents` (476), `#bushelOnlyLotBlock`; `engine/buyer-standing.ts#buyerStandingBlock`, `#getBuyerStanding`; `engine/flower-enterprise.ts#settleFloristDemand` (496–573); `tools/registry/market-channels.ts` (962, 1192) | source-verified |
| Observable/recoverable | `get_market_standing`, `flowerEnterpriseObservation` (margin, cull share, enabling tools), `get_nav_breakdown`, deadline wall and notices disclose state; `FLOWER_EXPIRY_DEADLINE`/`FLOWER_EXPIRED`/`FLOWER_SETTLEMENT` notices are written once per id by `advanceFlowerEnterpriseNight`. Refusal codes: `QUALITY_REFUSED`, `CAPACITY_EXCEEDED` (enabling `hold_flowers`), `ALREADY_SETTLED`, `NO_INVENTORY`, `CROP_QUALITY_REFUSED_CODE`, `BUYER_SUSPENDED`. | `engine/flower-enterprise.ts#flowerEnterpriseObservation` (927), `#advanceFlowerEnterpriseNight` (980), `#FLORIST_DEMAND_...`; `engine/observe-alerts.ts#namedDeadlines`; `tools/registry/market-channels.ts#get_market_standing` | source-verified |
| Settled/durable | `settleFloristDemand` posts `cash` debit / `crop_sales` credit once and records the settlement key; specialty contract settlement posts cash/receivables with clamped discount and shortfall charge; `advanceFlowerEnterpriseNight` emits one id-keyed notice per expiry/settlement and mirrors deadlines to the observation wall. Invariants reconcile ledger cash with `finance.cashCents` and contract status rules. | `engine/flower-enterprise.ts` (614–648); `engine/marketing-contracts.ts#settleDueCollections`; `engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Repeatable/economical | Annual demand headroom resets by `yearIndex`; `flowerDemandHeadroom` subtracts already-settled bunches; a second cycle/year gets fresh once keys; cull lots are cleared only through `sell_direct`/paid disposal, not florist revenue. | `engine/flower-enterprise.ts#floristDemandCapBunches`, `#flowerDemandHeadroom` (430–468); `lat.md/flowers.md#Markets and settlement` | source-verified |

## Evidence matrix

| Claim | Class | Source | Verdict |
|---|---|---|---|
| Cooling gate and capacity gate are live | source-verified | `infrastructure-assets.ts#flowerCoolingGate/#flowerCoolerCapacityGate` | Pass |
| Caller price/grade/headroom keys are rejected/ignored | source-verified | `diversification.ts` (619–625); `markets-specialty.ts` (1320–1373) | Pass |
| Grade floors at persisted florist grade at every outlet | source-verified | `flower-quality.ts#persistedFlowerSaleGrade`; `postharvest.ts` (649) | Pass |
| One-time cash/inventory posting and receivables | source-verified | `flower-enterprise.ts#settleFloristDemand` (496, 614); `marketing-contracts.ts#settleDueCollections` | Pass |
| Standing is applied at the direct florist channel | source-verified | `market-channels.ts#directSalePriceCents` (1192) | Pass |
| Standing is applied at `settle_florist_demand` and the recurring-florist specialty branch | source-verified | `flower-enterprise.ts#settleFloristDemand` (no standing read); `markets-specialty.ts` (no `getBuyerStanding`/`buyerStandingBlock`) | **Fail (`FL-02`)** |
| Delivery windows / IP identity gates are enforced | source-verified | `markets-specialty.ts` (421, 1086, 1330–1335); prior sales audit `63-flower-grade-premium-farmer` is **historical** | Pass |

## Findings touching this stage

- `FL-02` (**Medium**): the two dedicated florist settlement paths — `engine/flower-enterprise.ts#settleFloristDemand` and the recurring-florist branch of `tools/registry/markets-specialty.ts#specialtyMarketToolEntries` — never consult `getBuyerStanding`/`buyerStandingBlock` and do not scale price by standing, although `sell_direct` does. A persona that builds standing under florist contracts cannot realize it at these outlets. Fix and regressions in [`findings-and-fixes.md`](findings-and-fixes.md).

## Notes on excluded claims

- The prior sales-readiness finding that `settle_florist_demand` ignores standing is **historical**; it was re-derived from current source (not assumed) and is recorded as `FL-02`.
- `settle_specialty_contract` implements delivery windows, required documents and shortfall pricing; caller discount and grade knobs are ignored for florist programmes (1330–1335). No money-mint path was found in this trace.
- No runtime probe of a florist settlement was performed; source-derived once-key and ledger symmetry are the evidence.
