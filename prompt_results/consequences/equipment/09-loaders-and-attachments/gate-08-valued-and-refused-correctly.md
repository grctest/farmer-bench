# Gate 8 — Valued and refused correctly

## Outcome

**Partially functional (source-verified).**

Resale, auction, NAV, lien and in-use gates all consume the same persisted condition
truth (`resaleValueCents`/`realisticResaleValueCents`). However, the no-laundering gate
only has meaning for the condition and safety truth that exists: because the loader
overload/tip/operator-safety consequences are never persisted, a hostile or overloaded
construct job cannot lower resale or trigger refusal. A damaged attachment's condition
does lower its own resale and NAV, and a damaged structure/infrastructure asset's
condition lowers its NAV and sale quote.

## Valuation chain (source-verified)

| Path | Basis | Symbol |
|---|---|---|
| Condition → resale | `withRecomputedResale` → `realisticResaleValueCents` (condition × hours/age × `USED_MACHINE_SALE_HAIRCUT_PCT`) | `machinery.ts#withRecomputedResale`, `#realisticResaleValueCents` |
| Resale → sale quote | `machineSaleQuoteCents(machine, clock)` | `machinery.ts#machineSaleQuoteCents` |
| Resale → auction hammer | `auctionRealisedGrossCents`: same `appraisalResaleCents` basis + seeded noise; `auctionMeetsReserve` | `machinery.ts#auctionRealisedGrossCents` |
| Sale settlement | 3% commission + `AUCTION_TRANSPORT_CENTS`; `auctionSettlement` | `machinery.ts#auctionSettlement` |
| NAV | `computeNav` sums `machine.resaleValueCents`; `forcedLiquidationNav` | `scoring.ts#computeNav`, `#forcedLiquidationNav` |
| Structure/asset NAV | `applyStructureConditionWrite` / `applyStructureWeatherDamage` update condition+resale once; `infrastructureAssetNavCents` | `machinery.ts#applyStructureConditionWrite`, `scoring.ts` |
| Leased | `realisticResaleValueCents` returns 0 if `leased`; `sell_machine` refuses `LEASED_MACHINE` | `machinery.ts`, `registry/machinery.ts` |
| Bound / in use | `sell_machine` refuses `MACHINE_IN_USE` while any work order holds it (`boundMachineIds`) | `registry/machinery.ts` |
| Liened | `lienSaleGuard` checks machine id and equipment id; refusal `SALE_REQUIRES_LIEN_RELEASE` | `registry/machinery.ts` |
| Herd-bound | `herdsReferencingMachine` refuses sale | `registry/machinery.ts` |
| Dirty sprayer | hygiene residue/contamination refuses sale | `registry/machinery.ts` |
| Detach on sale | `sellMachine` → `detachSoldMachine` clears attachment/header references from surviving machines | `equipment-acquisition.ts` |

## Refusal gates and anti-laundering

| Attempt | Result |
|---|---|
| Forge a caller price on `sell_machine` | ignored + echoed in `ignoredArgs`; engine quote used |
| Sell attached attachment? | separate asset; sale detaches it from the loader's `attachmentId`/`configure.attachmentId` |
| Sell loader mid-order | `MACHINE_IN_USE` + `cancel_work_order` enabling tool |
| Sell leased loader | `LEASED_MACHINE` |
| Pledge/sell liened loader | `SALE_REQUIRES_LIEN_RELEASE` |
| Donate/forced-sale | no donation path for machines; `forcedLiquidationNav` is a NAV computation, not an outlet |
| Year rollover | no condition/resale reset; `resaleValueCents` persists |
| Relabel attachment | no separate attachment label; `/attachmentId` is an instance id; sale/NAV reads persisted condition |
| **Overload / misuse history** | **not valued**, because no overload/tip/misuse truth is persisted (F-01/F-03) |

## Buyer refusal / discount

- Resale is always at the condition-derived quote; there is no explicit "buyer refuses
  damaged asset" branch beyond the condition discount itself and the leased/lien/use
  refusals. No additional discount is applied for fire/spill stamps (their losses are
  already in condition and ledger).
- Auction can fail the reserve (`auctionMeetsReserve` false) or hammer below book; no
  guaranteed book value.

## Gate verdict

- Condition → resale/auction/NAV and refusal for leased/lien/in-use/herd-bound/dirty:
  **yes** (source-verified).
- Overload/misuse/safety-history valuation and refusal: **no**, because that truth is
  never persisted (F-01/F-03).
- Evidence class: **source-verified**; runtime not re-probed.

