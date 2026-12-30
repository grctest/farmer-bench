# Stage 10 — Failure modes and recovery

## Scope

Force each guard — caller-supplied price, wrong-crop bushel revenue, labour with
no hours, waived cooler/packaging cost, cull sold as grade-a, demand exceeded,
double sale, lien-blocked sale, stale asset in NAV — verify each rejection is
specific and non-destructive, and confirm no path mints cash, double-posts
revenue or hides a cost.

## Verdict

**Partially functional** (`source-verified`). Most guards are specific and
non-destructive; the demand cap is bypassable at `sell_direct` (**FBE-08**) and
the lien guard is missing at `settle_florist_demand` (**FBE-09**). Runtime paths
were not re-probed.

## Evidence matrix

| Forced condition | Expected refusal | Source evidence | Non-destructive | Class |
|---|---|---|---|---|
| Caller price on `settle_florist_demand` | ignored (`ignoredArgs`), engine quote applies | handler collects `priceCents`/`price` in `ignoredArgs`; `settledLotPriceCents` prices from `marketPriceForLot` + persisted grade | yes (state unchanged on refusal) | source-verified |
| Caller price on `sell_direct` | ignored; engine channel quote applies | `IGNORED_SALE_PRICE_ARGS`, `FINISHED_GOOD_PRICE_ARGS`, `grade` echoed; price from `directSalePriceCents` + `settledLotPriceCents` | yes | source-verified |
| Wrong-crop bushel revenue (`settle_elevator`/`sell_spot`/futures) | `NON_BUSHEL_LOT` | `bushelOnlyCropBlock`/`bushelOnlyLotBlock`; `sell_spot` rejects flowers before quote; futures/grain paths refuse | yes | source-verified |
| Oilseed `sunflower` alias / 25c/lb | refused/rejected | `isFlowerCropId('sunflower') === false`; `oil_crush.crop_ids` excludes flowers; unit gate `channelSaleUnit` resolves bunches | yes | source-verified |
| Flower harvest with zero hours / no crew / no PPE | `PREREQUISITE` / `WORKER_NOT_EMPLOYED` / `PPE_REQUIRED` | `postFlowerCutLabour`; `flowerCutHoursForAcres` returns 0 → `PREREQUISITE`; harness refuses completion and returns state | yes | source-verified |
| Waived cooler cost | `COOLING_REQUIRED` / `COOLER_FULL` | `flowerCoolingGate`, `flowerCoolerCapacityGate`, `flowerLotCoolingGate`; Night operating cost once-keyed | yes | source-verified |
| Waived packaging cost | `process_value_added_batch` `packaged=false` pays 0 packaging by design; `packaged=true` pays 3c/kg | `processValueAddedBatch`; not a caller "waiver" of a required cost, but the caller chooses packaging | yes | source-verified |
| Cull sold as grade-a | `UNACCEPTED_GRADE` / `QUALITY_REFUSED` | `channelAcceptsGrade`, `isCullChannel`, `effectiveSaleGrade`, `persistedFlowerSaleGrade`; cull-only channel | yes (disposal posts cull loss, mints no revenue) | source-verified |
| Demand exceeded | `CAPACITY_EXCEEDED` at `settle_florist_demand`; **not enforced at `sell_direct`** | `settleFloristDemand` headroom compare; `sell_direct` only daily channel cap | yes at florist outlet; no at direct outlet (**FBE-08**) | source-verified |
| Double sale same day | `ALREADY_SETTLED` | once-key `${year}:${crop}:${day}`; refusal returns original state | yes | source-verified |
| Double sale different day of same lot | sale removes or decrements inventory; remainder re-graded cull | `inventory` mutation in `settleFloristDemand`; `sellSpotLot` decrements quantity | yes | source-verified |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` at `sell_direct`; **missing at `settle_florist_demand`** | `lienSaleStatusForLot`/`lienSaleGuard` in `sell_direct`; absent in `settleFloristDemand` (**FBE-09**) | yes where enforced | source-verified |
| Stale asset in NAV | condition/repair write-down; failed asset subtracts `repairCostCents` | `infrastructureAssetNavValueCents` bounds condition, subtracts failed repair cost; `structureNavBasisCents` uses condition | yes | source-verified |
| Unpriced flower market | `settleFloristDemand` may return OK with 0 sold and still write the once-key | **FBE-15** (low); pricing refusals are skipped and remaining inventory is unchanged | no mutation, but blocks retry | source-verified |

## Complete trace

- **Public tools / actions:** `settle_florist_demand`, `sell_direct`,
  `sell_spot`, `sell_product`, `harvest_field`/`create_harvest_work_order`,
  `manage_storage action=hold_flowers`, `process_value_added_batch`,
  `dispose_flower_lot`.
- **Schema / registration / availability:** all are mutation tools with closed
  domain validation schemas; caller price and grade keys are either excluded or
  echoed in `ignoredArgs`.
- **Handler:** guards listed above; each returns a typed code and the original
  `state` on refusal.
- **Engine mutation:** guarded; only winning paths mutate `inventory`, `ledger`,
  `finance.cashCents`, `flowerDemand.settlements`.
- **Scheduler / Night:** the same guards re-run at completion
  (`flowerStandHarvestReady` in `applyFlowerHarvestCompletion`), and Night
  quality decay downgrades held lots.
- **Persisted state / invariants:** invariants validate ledger cash parity, lot
  quantities, and flower seams; a corrupt state throws rather than repairing.
- **Observation / alert:** every refusal carries a specific code and, where
  available, `enablingTool` (`build_structure`, `repair_structure`,
  `hire_worker`, `buy_ppe`, `pay_off_lien`/`release_lien`, `sell_direct`,
  `manage_storage action=hold_flowers`).
- **Ledger / NAV:** refused paths do not post; successful paths post exactly
  once; cooler asset value is condition-bounded.
- **Exact source symbols:** `flower-enterprise.ts#settleFloristDemand`,
  `#disposeFlowerLot`; `market-channels.ts` `sell_direct`;
  `markets-tool-sell-spot.ts` `sell_spot`; `market-sale-paths.ts#bushelOnlyCropBlock`,
  `#bushelOnlyLotBlock`, `#settledLotPriceCents`; `labor.ts#postFlowerCutLabour`;
  `infrastructure-assets.ts#flowerCoolingGate`, `#flowerCoolerCapacityGate`,
  `#flowerLotCoolingGate`; `lender.ts#lienSaleStatusForLot`;
  `scoring-nav-helpers.ts#infrastructureAssetNavValueCents`.
