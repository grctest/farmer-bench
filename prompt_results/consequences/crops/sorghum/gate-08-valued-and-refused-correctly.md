# Gate 8 — Valued and refused correctly

> Required proof: all outlets consume the same grade, moisture, frost and safety truth at 450¢/bu; no
> caller label upgrades a lot.

**Verdict: Partial.**
Run identity: seed 1, `realism_v1`, 365 days, `full`/`individual` resolved, `baseline`/`standard`/`pragmatist`. Runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `sell_spot`, `settle_elevator`, `sell_direct`/market channels (`src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`), `sign_specialty_contract`/`deliver_specialty`, donation (`src/farmbench/tools/registry/community.ts#communityToolEntries`), `pledge_collateral`. |
| Registration and availability predicate | `src/farmbench/tools/registry.ts#availableToolsForState`. |
| Handler | Markets, specialty, logistics, community and finance handlers. |
| Engine mutation | Inventory decrement + cash/receivables posting; standing and lien records. |
| Scheduler/Night caller | `src/farmbench/engine/market-system.ts` Night (contracts, grade aging, storage). |
| Persisted state | Lot grade/moisture/test weight/`storageQuality`/`donRiskPct`/`refusalReason`, market prices, contracts, receivables, standings, ledger. |
| Observation/alert | Sale-gate banner in the client; refusal codes in tool results. |
| Recovery action | Dry/aerate, re-grade, dispose, appeal, pay lien. |
| Buyer/disposal gate | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `#sellSpotLot`, `src/farmbench/engine/elevator.ts#buildSettlementTicket`, `#assertLotSaleable`. |
| Ledger/NAV settlement | `#sellSpotLot` posts cash and consumes inventory; ticket net reconciles to posted cash (`#settlementCashReconciliation`). |
| Exact source symbols | `src/farmbench/engine/markets.ts#marketCrop` (sorghum maps to itself), `#DEFAULT_PRICE_PROFILES.sorghum` (fallback 500¢), `src/farmbench/catalog/data/crops/sorghum.json` (450¢), `src/farmbench/engine/scenario.ts#buildStartingState` (catalog prices passed into `createMarketState`), `src/farmbench/engine/market-sale-paths.ts#gradeDiscountFromPriceCents`, `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`, `src/farmbench/engine/crop-quality.ts#cropQualityRefusal`, `src/farmbench/engine/drying.ts#effectiveGradeForLot`, `src/farmbench/engine/elevator.ts#elevatorMoistureDisposition`, `#elevatorDryingFeeCents`, `#elevatorScaleShrink`. |
| Evidence class | source-verified; 450¢/bu and 56 lb/bu are committed-artifact. |

## Same truth at every outlet

- **The sorghum truth is 450¢/bu, not corn's 460¢.** The catalog base price is 450 and `buildStartingState`
  feeds catalog base prices into `createMarketState`, so the live market profile for `sorghum` starts
  at 450 (the 500 in `DEFAULT_PRICE_PROFILES` is a no-catalog fallback only). `marketCrop('sorghum')`
  is `'sorghum'`; no alias routes it to corn.
- **The handling profile is sorghum's own** (`grainHandlingCropIdFor`), 56 lb/bu, grade ceiling 14%,
  safe storage 13–13.5%, elevator severe gate 18%.
- **One grade table.** `GRADE_DISCOUNTS` is the canonical object forwarded by every path. A
  `high moisture` sorghum lot takes 12%; `sample` 15%; `US No. 2` 2%; `US No. 3` 5%.
- **Lot-carried truth wins over caller labels.** `settledLotPriceCents` derives the grade from DON,
  germination, bruise and severe moisture before pricing; `effectiveGradeForLot` caps a suspect lot at
  `sample`; `#sellSpotLot` settles a sample-grade lot at the engine quote even if a caller passes a
  state-derived price.
- **Specialty programme.** `ip_sorghum` pays 40¢/bu on top of the local sorghum bid only with filed
  identity, moisture ≤ 13.5%, cleanout and off-type evidence (`src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS`).

## Gaps

1. **No scale shrink for sorghum.** `src/farmbench/catalog/data/grain-handling.json` gives sorghum
   `elevator_shrink_pct_per_moisture_point: null` and `elevator_drying_fee_cents_per_bu_per_point:
   null` (corn: 1.3–1.4%/point and 4–8¢/bu/point). At both spot (`markets-tool-sell-spot.ts`) and
   elevator (`logistics.ts`), a wet sorghum lot pays a flat 8¢/bu drying charge and **zero** quantity
   shrink, while its moisture still grades it `high moisture` (12%). Relative to corn, roughly
   5.4% of gross at 18% moisture is never recovered as shrink. This is a committed-artifact
   valuation gap, not a caller bypass.
2. **No sorghum refusal profile.** `#cropQualityRefusal` has branches for dry bean and barley only,
   so sorghum is never hard-refused for moisture/grade; the elevator severe gate (18%) is the only
   moisture refusal. Mycotoxin-suspect lots are capped at `sample`, not refused.
3. **No sorghum pest grade.** No `PEST_PROFILES` entry and no sorghum branch in harvest disease
   settlement, so pest/disease cannot lower a sorghum lot's grade.

## Bypass attempts

| Attempt | Result | Evidence |
|---|---|---|
| Relabel a frosted/wet lot | Caller grade is not the authority: `effectiveGradeForLot` and `settledLotPriceCents` re-derive from lot state; `high moisture` is already the ceiling at >14% | source-verified |
| Split the lot and sell the good half | Splitting does not clear persisted `storageQuality`/moisture/grade on the moved lot; `#transferGrainLot` keeps the record and clears only stale co-storage stamps | source-verified |
| Donate or feed the refused lot | Donation uses `#lotConsumptionBlock` via `#donationOutletDecision`; unsafe/held lots are refused | source-verified |
| Price sorghum as corn | `marketCrop` identity and the 56 lb/bu sorghum test-weight clamp; no alias | source-verified |
| Insurance | Crop insurance cannot be enrolled for sorghum at all (no `RMA_CROP_PROFILES` entry; `enroll_insurance` returns the unsupported-crop rejection) | source-verified |
| Collateral pledge | `#collateralOutletLotDecision` reads the persisted refusal and pledges a refused lot at zero | source-verified |
| Second sale | `#sellSpotLot` requires the lot to still hold the sold quantity and consumes it; haul/crop-share reservations block double use | source-verified |
