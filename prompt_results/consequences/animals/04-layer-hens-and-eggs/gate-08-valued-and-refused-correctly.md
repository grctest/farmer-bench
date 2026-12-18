# Gate 8 - Valued and refused correctly

**Gate verdict: PASS WITH GAPS** - every outlet consumes the persisted lot and herd truth, but
the range-housing premium is attributed from one arbitrary lot rather than the sold quantity.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `sell_product product=eggs` (`src/farmbench/tools/registry/markets.ts#marketsToolEntries` -> `sellLivestockProduct`); direct channel sale (`src/farmbench/tools/registry/market-channels.ts` -> `sellLivestockProduct`); `process_livestock` -> spent-hens; `send_to_processing` for spent hens; donation (`src/farmbench/engine/community.ts#donationOutletDecision`). |
| Registration/availability predicate | Livestock domain present; `sell_product` also available for processed goods. |
| Handler | `sellLivestockProduct`; `donationOutletDecision`; `neighbourSaleBlock`. |
| Engine mutation | Inventory lot quantities/values decremented; for matching cull products live head is removed through `removeHeadAndValue`; ledger posted. |
| Scheduler/Night caller | None at sale time; the Night cold-chain block sets lot grade beforehand. |
| Persisted state | Lot `grade`, `eggContaminationPct`/`storageQuality.eggContaminationPct`, `quarantined`, `origin.herdId`; herd `disease`, `treatments`, `clinicalSick`, housing kind. |
| Observation/alert | Sale refusals with `enablingTool`; `EGG_COLD_CHAIN`/`EGG_STALE` notices; `get_food_safety_status`. |
| Recovery action | `dispose_contaminated_eggs`, withdrawal completion, quarantine clearance, sale after grade steps. |
| Buyer/disposal gate | `lotFoodSafetyBlock` -> `LOT_QUARANTINED`; `livestockProductGateBlock` -> herd gate codes; `livestockLotWithdrawalBlock`; residue test (`RESIDUE_REJECTED` with once-keyed fine); `UNSOUND_LOT_GRADES`. |
| Ledger/NAV settlement | `settlementStageMultiplier = (1+cert) x welfare x honey x (egg shell x housing)`; base `settledLotPriceCents` grade discount; inventory book value removed; margin to `livestock_sales`, shortfall to `losses`. |
| Exact source symbol | `eggShellQualityMultiplier`, `eggHousingPremiumMultiplier`, `eggLotShellMultiplier` (module-private), `eggChoreGrade` (module-private), `eggLotGrade` (module-private), `EGG_SAFE_STORAGE_TEMP_C`, `settledLotPriceCents`, `GRADE_DISCOUNTS`. |
| Evidence class | source-verified. |

## What is proven

- **One persisted truth at every outlet.** The spot sale, the direct channel sale and donation
  all resolve the actual inventory lot (never a caller label). `lotFoodSafetyBlock` refuses any
  quarantined or unsafe lot before inventory moves; the herd gate runs the full
  `livestockSaleGate` for the lot's source herd (quarantine, standstill, control zone,
  withdrawal, clinical sickness, certificate); residue testing runs across all sold lots and a
  failure posts one once-keyed fine and refuses.
- **Caller labels cannot upgrade.** `eggPremium`, `eggPremiumPct`, `grade`, `qualityStamp`,
  `buyer` and other override keys are echoed back in `ignoredCallerArgs` and never price. Price
  keys are rejected as `INVALID_SALE` ("product price is catalog-controlled").
- **Grade is settled at collection**, persisted on the lot, and only stepped down later: shell
  < 80 -> B; range facility -> `free-range A`; stored lot B/C from the cold-chain block. The
  `eggLotShellMultiplier` (B 0.6, C 0.5) and canonical grade discount (B 0.1, C 0.28) both
  apply, so a downgraded lot prices below an A lot.
- **Spent-hen outlet**: `spent-hens` maps to `layer`, and processing/auction paths remove live
  head once via `removeHeadAndValue` (lots carry `sourceHerdId`/`headAlreadyRemoved` so a later
  catalog sale cannot remove the same head twice).
- **Refusal of abnormal eggs**: a contaminated or quarantined egg lot is refused at every
  product outlet (`LOT_QUARANTINED`), and the documented cure is the paid disposal.

## What is not proven / gaps

- **Range premium attribution.** `eggHousingPremiumMultiplier` is called with one source herd
  picked from the first egg lot with a resolvable origin (or the first layer herd). The sale
  settles all matching egg lots together, so a mixed-origin sale - or a sale of confinement
  eggs while a range lot sits first in inventory - earns the 1.12 range premium on the whole
  quantity. FB-LY-05 (part of the housing finding; Medium).
- **Shell multiplier is farm-wide, not lot-scoped.** `eggShellQualityMultiplier` averages every
  laying flock and takes the minimum multiplier across every stored egg lot, so one poor flock
  or one B lot discounts an unrelated A lot. It is conservative (cannot overpay), but it is not
  an attribution of the lot sold. Noted, not filed as a defect.
- **Warm-storage refusal cannot happen** because no egg lot can carry `holdingTempC > 7`
  (FB-LY-01); only the 21-day stale step is live.
- **Manual contaminated lots have no contamination share** (`quarantined` but
  `eggContaminationPct` absent), so `dispose_contaminated_eggs` refuses them with
  `LOT_NOT_CONTAMINATED` even though they are blocked as `UNSOUND_LOT`. FB-LY-03 (High).
- Donation consumes the lot-level gate but not the herd withdrawal clock
  (`sharedOutletLotBlock` is called without `withdrawalActive`), so eggs from a
  withdrawal-active flock can be donated, not sold. FB-LY-11 (Medium).
- There is no distinct buyer entity that refuses C-grade eggs: they are sold at a discount.
