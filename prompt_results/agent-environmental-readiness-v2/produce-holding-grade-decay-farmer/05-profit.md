# 5 — Profit

## Question

**Does the decayed grade settle at a lower price through every outlet, with a fixed-seed clamp counterfactual?**

## Sources

- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (line 645), `#rootStorageSettlementDock` (line 201), `#qualityAdjustedPriceCents` (line 438), `#NO_CONTRACT_CODE` (line 31)
- `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` (`immature 0.2`, `chilled 0.25`, `rotted 0.4`)
- `src/farmbench/engine/direct-channels.ts#channelSaleUnit` (line 37)
- `src/farmbench/tools/tool-codes.ts` (registered result codes)
- `src/farmbench/engine/scoring.ts#computeNav`
- `lat.md/enterprise-economics.md#Chains and sale paths`

## What works

- A signed pumpkin (strict-contract crop) settles cleanly (`probes/probe-profit.seed1.out`, seed 1, 5,000 lb, 4 c/lb quote):

  | condition (7 nights) | grade | storageLoss | sell_spot | sell_direct `direct_local` |
  |---|---|---|---|---|
  | fresh (no hold) | null | 0 | 3.99 c/lb | 4.00 c/lb |
  | cool 11.5 C / 72.5 % | null | 0.11 | 3.99 c/lb | 4.00 c/lb |
  | warm 20 C / 80 % | **rotted** | 0.37 | `UNSOUND_LOT` (0 c) | `UNSOUND_LOT` (0 c) |
  | chilled 4 C / 72.5 % | **chilled** | 0.35 | 1.995 c/lb | 2.00 c/lb |

  - A chilled grade takes the `0.25` grade haircut and the `0.35` storage dock, settling at 2 c/lb (50% lower) through both outlets.
  - The Night write-down is visible in NAV: `computeNav` records the reduced inventory value before the sale (`navBeforeCents` in the probe).
- The fixed-seed counterfactual is large: in-band cool holding preserves the sound grade; the warm store rots by night 2 and every outlet refuses the lot.
- The contract gate works as designed: `sign_marketing_contract` creates an open buyer contract for pumpkin and the same lots then settle on spot and both direct channels.

## What is broken or missing for an AI agent

1. **High — `NO_CONTRACT` is an unregistered result code.** Without a signed buyer, `settledLotPriceCents` returns `NO_CONTRACT_CODE = 'NO_CONTRACT'` (`market-sale-paths.ts:31,111`). That string is not in `src/farmbench/tools/tool-codes.ts`, so the dispatcher classifies the domain refusal as `HARNESS_ERROR` (`"tool sell_spot returned unregistered result code NO_CONTRACT"`, `probes/probe-profit.seed1.out` → `unsignedReachability`). An autonomous agent sees a harness failure, not an actionable "sign a contract" refusal.
2. **High — the storage dock is erased by whole-cent rounding at produce prices.** `settledLotPriceCents` computes `settledValueCentsPerUnit = Math.round(valueCents / quantity)` and `applyStorageCap` rounds `gradeAdjustedMarketPriceCents × (1 − storageDock)` to whole cents. At the 4 c/lb pumpkin quote, any loss below ~12.5% rounds back to 4 c. Runtime table (`probes/probe-profit.seed1.out` → `roundingTable`):

   | storageLossPct | settled price c/lb |
   |---|---|
   | 0.00 / 0.05 / 0.10 / 0.11 / 0.125 | **4** |
   | 0.13 / 0.15 / 0.20 / 0.22 | 3 |

   So the 7-night cool lot (0.11 loss, NAV already written down to 17,802 c) sells for the **full fresh price** — an agent that only reads the settlement learns nothing. The claim "the decayed grade settles at a lower price" holds only via the grade string (chilled at any chill, rotted → refusal) or once loss passes 12.5%.
3. **Medium — direct channels default the produce unit to `bu`.** `channelSaleUnit` returns `unit_by_crop[crop] ?? capacity_unit ?? 'bu'`; the markets catalog declares only `sunflower: 'lb'` for the direct channels, so a pumpkin (lb) sale is booked as `channelUnit: "bu"`, `saleUnit: "bu"`, `counterKey: "direct_local:pumpkin:bu:…"` and `expectedUnit` is undefined so lot-unit validation is skipped. On `direct_csa` (labour 1.5 min/unit, 600 units/day) this charges 22,500 c of labour for a 500 lb sale against 2,000 c revenue → **net −20,500 c** (`probes/probe-profit.seed1.out`). `direct_local` has no labour rate so the mislabel is silent there.
4. **Medium — rotted produce is a dead end.** `rotted` is in `UNSOUND_LOT_GRADES`, so every sale outlet refuses it with `UNSOUND_LOT` and `enablingTool: 'sample_lot'`. `sample_lot` only stamps specialty identity evidence and cannot clear the grade; there is no crop-lot disposal tool (only finished-good/egg/residue disposals). The lot is stuck in inventory permanently (still marked down in NAV).
5. **Low — the signed/unsigned refusal points at a phantom tool.** `noContractRefusal` (`market-sale-paths.ts:117`) sets `enablingTool: 'sign_forward_contract'`, which is not a registered tool; the registered tool is `sign_marketing_contract`.
6. **Info — limit orders are closed to produce.** `place_limit_order` refuses the lb lot with `NON_BUSHEL_LOT` ("limit orders settle only in bu") — the gate is correct, but it means `sell_spot` and `sell_direct` are the only reachable outlets for a produce lot; "every outlet" cannot include the limit-order book.
7. **Info — settlement fails closed for a lot with no grade string.** A sound produce lot carries `grade: null`; `effectiveGradeForLot` resolves it to `US No. 1` (0% discount). A pumpkin has no published US-number grade ladder, so this default is a silent assumption rather than a represented produce grade.

## Exact fixes

- `src/farmbench/tools/tool-codes.ts`: register `'NO_CONTRACT'` in the tool result-code union (or map `NO_CONTRACT_CODE` to the existing `CONTRACT_REQUIRED`-style code) so the dispatcher returns a clean refusal with `enablingTool`.
- `src/farmbench/engine/market-sale-paths.ts#noContractRefusal` (line 111): change `enablingTool: 'sign_forward_contract'` to `'sign_marketing_contract'`.
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (lines 645–880): apply the storage dock in cents to the revenue amount (`quantity × price`) instead of rounding the per-unit price first; e.g. compute `paymentCents = round(gradeAdjustedMarketPriceCents × quantity × (1 − storageDock))` and settle on `paymentCents`, so a 0.11 loss on 5,000 lb is $44 rather than $0.
- `src/farmbench/catalog/data/markets/markets.json` (channels `direct_local`, `direct_csa`, `food_hub`): add `"pumpkin": "lb"` to `unit_by_crop`; and in `src/farmbench/engine/direct-channels.ts#channelSaleUnit` default to the crop's catalog sale unit rather than `'bu'`, with a hard refusal on a lot-unit mismatch.
- `src/farmbench/engine/waste-system.ts` / a disposal tool: expose a crop-lot disposal action (mirroring `disposeExpiredGradedLot`) for `UNSOUND_LOT` lots, and stop `enablingTool: 'sample_lot'` from suggesting a tool that cannot clear the grade (`food-safety.ts` `UNSOUND_LOT` builders).
- `src/farmbench/engine/market-sale-paths.ts` `GRADE_DISCOUNTS` doc/logic: give produce a represented grade (e.g. `produce_a`) instead of relying on the `US No. 1` default.

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed 1)
- Outcome: **PARTIAL** — the decayed grade settles lower through spot and direct once the grade string steps (chilled), but sub-12.5% storage loss is rounding-invisible, unsigned sales return `HARNESS_ERROR`, and a rotted lot is a dead end.
