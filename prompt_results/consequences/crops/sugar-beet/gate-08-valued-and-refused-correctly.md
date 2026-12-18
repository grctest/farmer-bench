# Gate 8 — Valued and refused correctly (sugar_beet)

Verdict: **Partial.** Every outlet that can actually receive a beet lot prices from persisted lot
truth, and no caller label upgrades a lot, but the outlets do not consume the same quality truth
(spot reads sugar/tare through lot value and grade; the co-op contract reads only grade), a value
factor above 1 cannot lift cash, and there is no co-op refusal path for root lots.

## Trace tuple

| Element | Sugar-beet trace | Evidence class |
|---|---|---|
| Public tool/action and schema | `sell_spot`, `sign_marketing_contract` + Night settlement, `deliver_to_coop`, `donate` | source-verified |
| Registration/availability predicate | `sell_spot` order 22 phase `E`; `deliver_to_coop` order 84.5; `donate` order 87 | source-verified |
| Handler | `sellSpotToolEntries`, `marketsToolEntries`, `communityToolEntries` | source-verified |
| Engine mutation | `sellSpotLot` consumes the lot and posts cash/`crop_sales`; forward settlement consumes lots into contract revenue; donation reduces inventory with no cash | source-verified |
| Scheduler/Night caller | `market-system.ts:548` → `settleDueForwardContracts` | source-verified |
| Persisted state | Lot `valueCents`, `grade`, `storageQuality` (sugar/tare/value factor), contract `deliveredQuantity`/`shortfallQuantity` | source-verified |
| Observation/alert | Root-lot sugar/tare/grade readout; `CONTRACT_FALLBACK_APPLIED`; sample grade in field note | source-verified |
| Recovery action | Sign a contract; protect clamp; sell before window | source-verified |
| Buyer/disposal gate | `settledLotPriceCents` (spot), `qualityAdjustedPriceCents` (forward), `donate` safety block | source-verified |
| Ledger/NAV settlement | `sellSpotLot` posts cash + `crop_sales`; forward posts cash/receivables; donation posts nothing and neutralizes NAV | source-verified |
| Exact source symbol | `market-sale-paths.ts#settledLotPriceCents`, `#lotQualityPricingInputs`; `crop-quality.ts#sugarBeetQuality`, `#cropQualityRefusal`; `grade-discounts.ts#GRADE_DISCOUNTS`; `marketing-contracts.ts#settleDueForwardContracts`; `elevator.ts#buildSettlementTicket` | source-verified |

## One persisted truth, three different readers

- **Spot (`sell_spot`):** for a tonne lot, `unitPrice` is rescaled to the catalog base (4,800 ×
  standing) and `qualityAdjustedMarketPriceCents = unitPrice × (1 − GRADE_DISCOUNTS[grade])`.
  Payable is `min(lotValue/quantity, gradeAdjusted)` unless the unreachable `stateDerivedValueFactor`
  branch fires. So sugar/tare reach cash through the lot's harvest value factor **and** the grade
  band, capped at the base price.
- **Co-op forward contract (`settleDueForwardContracts`):** price is
  `qualityAdjustedPriceCents(reputationBasePrice, lot.grade)`; the lot's value factor, sugar and tare
  are ignored, and the contract unit (`t`) is matched against the lot unit. A frozen/rotted lot that
  still grades US No. 1 is paid the full contract price per delivered tonne.
- **Elevator ticket (`settle_elevator`):** if reached through the haul unit-confusion path, the lot
  is priced against the raw `sugar_beet` market quote (profile base 600, default `bu` unit) rather
  than the catalog 4,800 ¢/t, roughly an 8× underpay.
- **Co-op delivery (`deliver_to_coop`):** refuses root lots (`lot.unit !== 'bu'`), so the 2% premium
  and patronage split are unreachable for sugar beet.

## Value factor above 1

The prompt's specific target: `settledLotPriceCents` can raise payable to
`basePrice × min(settledValueFactor, 1.2)` only when `stateDerivedValueFactor === true`, which
requires the lot to carry `settledValueFactor`. No production writer stamps that field on any lot
(the harvest path computes a local `settledValueFactor` only to price `valueCentsPerUnit`;
`grep` finds reads in tool files and one test fixture). The branch is therefore unreachable, and a
factor above 1 cannot lift cash above the grade-adjusted base at the reachable outlets.

## Refusal

`cropQualityRefusal` has branches for dry bean and barley but none for sugar beet. A low-sugar,
high-tare or frozen beet lot is not refused; it is downgraded (`US No. 2`, `sample`) or decayed. A
persisted `refusalReason` on the lot is the only hard refusal input. `contaminationDowngrade` is not
reachable because sugar beet has no specialty programme (`SPECIALTY_PROGRAMME_TERMS`).

Gate 8 is **Partial**.
