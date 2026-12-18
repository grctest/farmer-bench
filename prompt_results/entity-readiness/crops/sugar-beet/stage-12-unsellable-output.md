# Stage 12 — Unsellable and failed output (`sugar_beet`)

**Result: fully functional.** Gates E R X F O S P pass. Evidence: source-verified (no runtime probe).

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Coop gate failure → 0.8 fallback, not a cash mint | `timing-curves.ts#contractSaleMode` (#1082), `#CONTRACT_FALLBACK_FACTOR` (#1111), `#CONTRACT_FALLBACK_AUTHORISED_CROPS` (includes sugar_beet); `market-sale-paths.ts#contractFallbackPriceCents` (#346); harvest factor at `crop-completion-harvest.ts#955-961` | source-verified |
| Low-sugar / high-tare downgrade | `crop-quality.ts#sugarBeetGradeForMeasuredQuality` (#279) → US No.2 / sample; `grade-discounts.ts#GRADE_DISCOUNTS`; `settledLotPriceCents` grade floor | source-verified |
| Frozen clamp / rejected delivery path | `crop-quality.ts#applyRootFrostExposure` (#483), `#rootFrostExposureLossPct` (#474); `market-sale-paths.ts#saleRefusalFor`/`#CROP_QUALITY_REFUSED_CODE` (#34, #157); `food-safety.ts#refusedLotDisposal` | source-verified |
| Hard stop: nothing can be sold | `market-sale-paths.ts#unsellableCropRefusal` (#144) and zero-pay `refusedSaleDisposal` (#242) when base price ≤0 or grade-adjusted price ≤0 (#607-623); `NO_CONTRACT_CODE` (#31) for strict crops | source-verified |
| No double sale / no minted lot on refusal | `harvest.ts#harvestToInventory` throws on invalid mint (#809-827); `sellSpotLot` stamps `incomePostedStamp`; `market-sale-paths.ts#strawIncomeAlreadyPosted` (#253); `assertStateInvariants` (`state/invariants.ts#127`) | source-verified |
| Persisted refusal cannot be cleared by a caller label | `market-sale-paths.ts#withPersistedRefusalReason` (#100), `lotQualityPricingInputs` carries `refusalReason` (#228), `settledLotPriceCents` treats it as a hard refusal (#560-603) | source-verified |

## Complete trace

| Element | Current reality |
|---|---|
| Public tool / action + schema | `sell_spot` (`markets-tool-sell-spot.ts#128`), `sell_to_channel`, `settle_specialty_contract`, `manage_storage` (`protect_clamp`, disposal), `get_storage_status`, `get_coop_equity`; closed registry schemas via `registry.ts#844-905`. |
| Registration / availability | Single registry entries; `availableToolsForState` (#1054) and phase locks; refusal paths are reachable from every sale handler via the shared `settledLotPriceCents` call. |
| Handler → mutation | Refusal handlers return `code`, `payableCents: 0`, `settlementCents: 0`, `enablingTool`, and a `disposal` descriptor; the lot is not consumed; accepted sales consume quantity and post cash once. |
| Scheduler / Night caller | Night frost exposure and storage shrink run in `agronomy.ts#2196-2203`; Night notices carry recovery tools (`re-clamp or sell`). |
| Persisted state / invariant | `refusalReason`, `incomePostedStamp`, `storageQuality.storageLossPct`, `clampCondition`; invariants reject a graded lot sold twice and non-finite cash/quantity. |
| Observation / alert | Root holding alerts (`rootHoldingAlerts`), frost notices, refusal codes with enabling tools; `get_field_status` contract-settlement mode (broken hint `SB26-05`, which is friction not a blocked fallback). |
| Ledger / NAV | Zero-pay refusals post no crop-sale credit; only the published disposal cost is debited (`refusedLotDisposal`); NAV keeps the refused lot at its haircut book value until disposal. |
| Evidence class | source-verified. |

## Assessment

A sugar-beet lot can be downgraded, frozen, refused, or left with no coop buyer; each path
has a state-derived refusal/settlement outcome and none mints money. The fallback is a
priced 0.8 spot/feed factor (`CONTRACT_FALLBACK_FACTOR`), not a hard no-sale gate, and a
zero-pay refusal routes only to a posted disposal. The caveat from stage 10 is that the
cooperative *delivery* action itself is unreachable for `t` lots (`SB26-01`), so the
fallback is exercised through `sell_spot` rather than through a coop outlet.
