# Stage 10 — Interaction with the elevator, buyer and neighbour co-op state

**Verdict: Partially functional.** The co-op and spot elevator share a physical receiving cap and ledger accounts, but they do not share settlement truth or standing: the co-op path bypasses grade/dockage gates and the buyer key is canonicalized to `elevator`.

## Evidence matrix

| Claim | Evidence class | Source symbol (file:line) | Gate / result |
|---|---|---|---|
| `buildSettlementTicket` and channel settlement treat co-op consistently with spot elevator | source-verified (false) | `buildSettlementTicket` (`engine/elevator.ts:755-808`) is used by `logistics.ts:561`; `deliver_to_coop` uses `sellSpotLot` with raw price and zero drying fee (`community.ts:205-226`) | Effective / fail (OB-CR-02) |
| No bypass of grade, dockage or moisture truth | source-verified (false) | `sell_spot` applies `settledLotPriceCents`, `elevatorScaleShrink`, `elevatorDryingFeeCents`, severe-moisture gate (`markets-tool-sell-spot.ts:142,299-395`); co-op delivery applies none | Effective / fail |
| Co-op neighbour state and `coop_contract` channel share persisted standing | source-verified (false) | neighbour `neighbour-coop.standing = 50` vs `counterpartyStanding['coop_contract']` default 70 (`community.ts:277`); no code mirrors one to the other | Effective / fail (OB-CR-05) |
| Competing `npc-prairie` does not receive member terms | source-verified | `npc-prairie` exists only in `competitors.json`; no tool alias resolves it as a buyer; `COUNTERPARTY`/standing keys are explicit | Exposed / pass |
| Shared receiving capacity | source-verified | `CANONICAL_DELIVERY_DEST.coop_contract = 'elevator'` (`logistics.ts:114`), `ELEVATOR_DAILY_BU_CAP = 5000` (`logistics.ts:85`) | Effective / pass (physical), fail (attribution) |

## Full end-to-end trace

1. **Public tool/action + exact schema.** `sell_spot` (`buyer` may resolve to `coop_contract` through ranked destinations), `deliver_to_coop`, `haul_load`/`schedule_delivery` (`dest: coop_contract`), `get_market_channels`, `get_community`.
2. **Registration/availability predicate.** `sellSpotToolEntries` phase `E`; `communityToolEntries` phase `M/A/E`; `logisticsToolEntries`; `TOOL_REGISTRY` duplicate check (`registry.ts:434`).
3. **Handler.** `sell_spot` builds a grade/drying/dockage path through `counterpartySalePriceCents` and `buildSettlementTicket` inputs (`markets-tool-sell-spot.ts:142-395`, `logistics.ts:561`). `deliver_to_coop` goes straight to `sellSpotLot` at raw spot (`community.ts:216-226`).
4. **Engine mutation.** Both consume inventory and post `cash`/`crop_sales`; only `sell_spot` may debit `storage`/dockage and apply shrink. Only `deliver_to_coop` posts patronage and co-op equity.
5. **Scheduler/Night caller.** Shared `kind:'delivery'` bookings are canonicalized to `elevator` and consumed by `haul_load` (`logistics.ts:717-741`); misses are penalized against `elevator` (`market-system.ts:668-686`).
6. **Persisted state + invariants.** `marketSalePaths.counterpartyStanding`, `neighbours[].standing`, `programsState.funds['delivery_miss:*']`, ledger accounts; no invariant requires cross-store standing equality or equal gate treatment across outlets.
7. **Observation/alert.** `get_market_standing` and `get_community` report the two different standings; `buildObservation` co-op block has no standing.
8. **Ledger/NAV settlement.** `scoreFarmRun` includes cash, inventory and haircut co-op equity (`scoring.ts:150-151`, `:559`); the co-op sale inflates both sale revenue and equity, while the elevator sale nets dockage.
9. **Exact source symbols.** `engine/elevator.ts#buildSettlementTicket`, `engine/market-sale-paths.ts#settledLotPriceCents`, `#gradeDiscountFromPriceCents`, `tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`, `tools/registry/logistics.ts#CANONICAL_DELIVERY_DEST`, `#ELEVATOR_DAILY_BU_CAP`, `tools/registry/community.ts#deliver_to_coop`, `engine/market-system.ts#applyDeliveryWindowMisses`.
10. **Evidence class.** Source-verified; runtime not re-probed.

## Stage conclusion

The two outlets share a receiving queue and accounts but not settlement truth. The co-op path is a privileged outlet: full spot, no dockage, no grade gate, plus patronage and equity. The competitor `npc-prairie` remains correctly separate.
