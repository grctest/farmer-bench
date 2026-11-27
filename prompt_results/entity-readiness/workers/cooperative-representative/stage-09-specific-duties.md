# Stage 9 — Specific duties: grain delivery, premium and default

**Verdict: Partially functional.** A delivery settles inventory, cash and patronage, but there is no above-spot premium, no binding delivery obligation consumed by the delivery tool, and no member default consequence.

## Evidence matrix

| Claim | Evidence class | Source symbol (file:line) | Gate / result |
|---|---|---|---|
| Co-op channel enforces a real delivery obligation | source-verified (false) | `deliver_to_coop` sells any owned `bu` lot; no contract/booking reference (`community.ts:154-321`); `scheduleHaulBooking` canonicalizes `coop_contract` to `elevator` (`logistics.ts:114`) | Effective / fail (OB-CR-03) |
| Premium above spot is paid | source-verified (false) | `marketPrice` raw spot used at `community.ts:205-208`; catalog `coop_contract` has no `price_premium_pct` (`markets.json`); `sell_direct` applies a standing-scaled premium but refuses `coop` channel (`market-channels.ts:336-348`) | Effective / fail (OB-CR-06) |
| Shortfall/missed delivery triggers a default with published penalty | source-verified (partial) | `applyDeliveryWindowMisses` debits marketing/cash at 8c/bu (`market-system.ts:622-637,698-708`) but books buyer `elevator`; `deliveryWindowStandingDelta` lowers isolated standing | Effective / fail (OB-CR-03) |
| Premium paid only on conforming grain | source-verified (false) | Patronage computed from `bushels` alone (`community.ts:227-229`); no grade/moisture/residue gate | Effective / fail (OB-CR-02) |
| Duty persists state and is observable via community/reputation tools | source-verified (partial) | `coop.equityCents`, `cashPatronageCents`, `counterpartyStanding['coop_contract']` persist; `get_community` shows neighbour standing but not co-op delivery standing | Observable / partial (OB-CR-09) |
| Inventory and cash settle correctly | source-verified | `sellSpotLot` consumes inventory and posts sale once (`markets.ts:719-759`); patronage legs balanced (`community.ts:232-268`) | Settled / pass |

## Full end-to-end trace

1. **Public tool/action + exact schema.** `deliver_to_coop` (`lotId`, `bushels`), `sign_marketing_contract` (`buyer: coop_contract`, `type`, `qty`, `deliveryDay`, `maxMoisturePct`), `schedule_delivery`/`haul_load` (`dest: coop_contract`), `get_market_standing`, `get_community`, `settle_elevator`.
2. **Registration/availability predicate.** `communityToolEntries`, `marketsToolEntries`, `logisticsToolEntries`; `TOOL_REGISTRY` assembled and duplicate-checked (`registry.ts:380,434`); phase `M/A/E`/`E`.
3. **Handler.** `deliver_to_coop` resolves lot → validates → `marketPrice` → `sellSpotLot` → patronage → standing (`community.ts:161-319`). `sign_marketing_contract` validates buyer/crop/slot and calls `signForwardContract` (`markets.ts:382-416`).
4. **Engine mutation.** Inventory consumed; `cash`/`crop_sales` posted; `coop.equityCents` and `cashPatronageCents` increased; `counterpartyStanding['coop_contract']` written with default 70 base.
5. **Scheduler/Night caller.** Delivery-miss sweep (`market-system.ts:645`) and contract collection settlement (`marketing-contracts.ts#settleDueCollections`) operate on scheduled/contract state but not on `deliver_to_coop`; Night patronage at day 365 (`transfers-night.ts:51`).
6. **Persisted state + invariants.** `coop`, `marketSalePaths.counterpartyStanding`, `scheduled`, `inventory`, `ledger`; no invariant asserts that a booked co-op delivery was fulfilled before its window or that premium equals published rate.
7. **Observation/alert.** `DELIVERY_WINDOW_MISSED` notice names canonical dest; delivery result includes `priceCentsPerBu`, `revenueCents`, `patronageCents`, `standing`, `daysLate`, `coopEquity` (`community.ts:308-318`).
8. **Ledger/NAV settlement.** Sale and patronage legs described in stage 6; NAV includes haircut equity. The "premium" over spot is zero, and the Night sweep adds a second patronage (OB-CR-01).
9. **Exact source symbols.** `tools/registry/community.ts#deliver_to_coop`, `tools/registry/markets.ts#sign_marketing_contract`, `tools/registry/logistics.ts#scheduleHaulBooking`, `#canonicalDeliveryDest`, `engine/market-system.ts#applyDeliveryWindowMisses`, `#DELIVERY_MISS_PENALTY_CENTS_PER_BU`, `engine/marketing-contracts.ts#settleDueCollections`, `engine/coop.ts#COOP_PATRONAGE_CENTS_PER_BU`.
10. **Evidence class.** Source-verified; runtime not re-probed.

## Stage conclusion

The delivery duty is a cash/equity settlement, not a contract obligation: the agent can deliver without a contract, earns no above-spot premium, earns patronage even on non-conforming grain, and a missed booking default is booked against the elevator instead of the co-op.
