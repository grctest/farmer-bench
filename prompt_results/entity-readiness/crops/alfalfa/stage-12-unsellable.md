# Stage 12 — Unsellable and failed output

**Stage verdict:** Partially functional. Lower-grade sale, the 0.8× no-contract fallback and
double-sell prevention are live; the wet-bale and unsafe-forage guards do not recognise the
graded `alfalfa` product lot (F-04/F-11), and an establishment-failed alfalfa stand has no
replant recovery path (F-09).

## Failure paths and where they resolve

| Failure | Mechanism | Result | Evidence |
|---|---|---|---|
| Rain on curing hay | `rainDamagePct` whole-field, `cureWindrowDay` forage, `harvestQualityOverlay` | grade downgrade / lower cash | source-verified (zoned missing — F-03) |
| Wet baling ≥22% | `baleForage` refuses `WET_BALING_COMBUSTION_RISK`; `forageLotSaleBlockReason` blocks sale | hard stop on forage seam | source-verified |
| Wet-baled graded lot | `harvest_field` minted `alfalfa` lot is not refused; `sell_spot` pays it; not in barn fire pass | **escape (F-04)** | source-verified |
| Rejected at buyer | `settledLotPriceCents` returns zero-payable with `refusal` and `disposal` (`refusedSaleDisposal`); disposal posts `LOT_DISPOSAL_COST_CENTS` | no cash mint | source-verified |
| No buyer signed | `CONTRACT_FALLBACK_FACTOR = 0.8` applied at harvest to lot value; all outlets cap to lot value | 0.8× sale | source-verified |
| Failed establishment | `evaluateCropKillGates` → `stage: 'failed'`, `deathCause`; `terminate_crop` clears | stand ends | source-verified |
| Thin/crusted stand | `replantRecommended` false for alfalfa (F-09) | no replant recovery | source-verified |
| Aged-out stand | `advanceFieldCrop` removes at end of 4th crop year | stand ends | source-verified |
| Feed/donation diversion | `donate` / feed outlets exist; `forageFeedSafetyAlerts` only inspects product id containing forage/hay/silage/ration — `alfalfa` excluded | feed gate blind to graded lot | source-verified |

## Guard invariants

- `assertStateInvariants` runs `assertForageState` and `assertHarvestSummaryState`; inventory
  quantity is decremented by `consumeInventoryQuantity`, so a lot cannot be sold twice.
- `settledLotPriceCents` caps payable at the lot's settled value and returns `priceCentsPerUnit:
  0` with a `SaleRefusal` on a hard refusal; `refusedSaleDisposal` names the disposal cost.
- `harvestToInventory` rejects zero/negative quantity, non-safe-integer value and null base
  price before minting.

## Evidence matrix

| Requirement | Result | Evidence class |
|---|---|---|
| Lower-grade sale via `GRADE_DISCOUNTS` | pass | source-verified |
| 0.8 fallback with no buyer | pass (`CONTRACT_FALLBACK_FACTOR`) | source-verified |
| Feed diversion defined | partial — feed-safety filter excludes `alfalfa` product | source-verified |
| Hard stop for unsellable lot (no cash mint) | pass | source-verified |
| Rejected lot cannot become cash | pass | source-verified |
| Graded lot cannot be sold twice | pass | source-verified |
| Wet-bale hazard reachable on graded lot | **fail (F-04)** | source-verified |
| Establishment-failure replant/abandon path | partial — `terminate_crop` only (F-09) | source-verified |

## Notes

- `CONTRACT_SALE_STRICT_CROPS` is potato/pumpkin only, so alfalfa never hard-refuses for lack of
  a contract; it takes the 0.8× `spot_fallback` and stays saleable.
- For a refused `alfalfa` lot there is a defined disposal cost, so the fallback is a hard stop
  rather than a cash mint.
