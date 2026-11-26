# Stage 10 — Resale, auction and NAV value

**Stage verdict:** Functional. Both sale outlets derive price from state, enforce the lien/in-use gates, net the 3% + 15,000¢ settlement once, and depreciate/noise the auction hammer as specified. Evidence `source-verified`; runtime `not re-probed`.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `sell_machine` / auction quote from engine, not caller | `tools/registry/machinery.ts#sell_machine:511-632` (`machineSaleQuoteCents` `:550`); `tools/registry/machinery-auction.ts#settle:180-198` | `source-verified` | Effective | Pass — no caller price arg; only a seller-set `reservePriceCents` is admitted |
| `resaleValueAtCondition` / `realisticResaleValueCents` | `engine/machinery.ts:265-315`, `#withRecomputedResale:286-298`, `#USED_MACHINE_SALE_HAIRCUT_PCT:1143`, `#machineSaleQuoteCents:1151-1153` | `source-verified` | Effective | Pass — condition applied once from stable full-condition basis; hours/age/haircut via `appraisalResaleCents` |
| Auction net 3% commission + 15,000¢ transport | `engine/machinery.ts#AUCTION_COMMISSION_RATE:1107`, `#AUCTION_TRANSPORT_CENTS:1109`, `#auctionSettlement:1300-1319` | `source-verified` | Settled | Pass |
| ~4%/yr depreciation to floor 0.4, ±10% noise | `engine/machinery.ts:1112,1118,1121-1123,1130-1136`; `#auctionRealisedGrossCents:1195-1248` | `source-verified` | Effective | Pass — `ageFactor = max(0.4, 1 - years*0.04)`, noise `(draw-0.5)*2*0.1` on `machinery.auction` stream |
| 7,500¢ relist; lien-release gate on both sale paths | `engine/machinery.ts#Auction_RELIST...:1115`; `tools/registry/machinery-auction.ts#relist:321-428` (fee posting `:388-405`); `sell_machine:526-540`, `settle:158-173`, `relist:348-363` (`lienSaleGuard`) | `source-verified` | Reachable / Effective | Pass — `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: release_lien` in result data |
| Cash/receivable/NAV post once; no buyer price | `tools/registry/machinery.ts:559-606`; `tools/registry/machinery-auction.ts:232-279`; `engine/effects.ts#applyEffects:104-115` | `source-verified` | Settled / Durable | Pass — balanced `cash`/`equipment`/`other_income`/`equipment_disposal_loss` postings; machine removed from fleet once |
| Used mint NAV basis consistency | `tools/registry/machinery.ts:438-445` (resale = `round(price * condition/100)`) vs `engine/machinery.ts#realisticResaleValueCents:305-315` | `source-verified` | Effective | **Fail** — mint skips hours/age/haircut until first wear/repair recompute (`UT75-010`) |

## Full end-to-end trace

- **Public tool / exact schema:** `sell_machine` (`action: sell`, `phase M/A/E`, schema `machineId`/`machine_id`); `list_machine_auction` (`machineId`, `reservePriceCents`/`reserve_price_cents`); `settle_machine_auction` (`listingId`/`listing_id`/`id`); `relist_machine_auction` (`listingId`, optional new reserve).
- **Registration / availability:** `auctionToolEntries` spread once into `machineryToolEntries` (`tools/registry/machinery.ts:634`); no availability predicates; uniqueness asserted.
- **Handler:** `sell_machine` (`tools/registry/machinery.ts:517-630`), list (`:35-109`), settle (`:121-315`), relist (`:327-425`).
- **Engine mutation:** machine removal (`sellMachine` `engine/equipment-acquisition.ts:47-68`; auction filter `machinery-auction.ts:289-293`), `machineAuctions` listing status transitions (`open`→`not_sold`→`relisted`→`sold`), ledger postings, cash recompute.
- **Scheduler / Night caller:** no Night caller needed — all four tools are synchronous; seed published at `createRun` (`engine/run-config.ts#publishWeatherSeed`) so `machinery.auction` draws are seed-addressed.
- **Persisted state + invariants:** `machineAuctions` seam, `machinery.machines`, ledger postings, `finance.cashCents`; `assertStateInvariants` money bounds; `lienSaleGuard` uses persisted `programsState.applications`.
- **Observation / alert:** `get_machinery_status` exposes `resaleValueCents`, `fullConditionValueCents`, `bookValueCents`, `saleQuoteCents`, `estimatedAgeYears` (`tools/registry/machinery.ts:291-299`); `NEEDS_RELIST` result directs relist; `SALE_REQUIRES_LIEN_RELEASE` result names `release_lien` (both passive as notices — `UT75-008`).
- **Ledger / NAV settlement:** one balanced posting per sale; gain to `other_income`, loss to `equipment_disposal_loss`; NAV machinery bucket falls by the removed machine's resale (`engine/scoring.ts:461-462`); forced-liquidation haircut `machinery: 0.75` (`scoring.ts:658`).
- **Callers / rollback / duplicates / units:** `UNKNOWN_MACHINE`, `UNKNOWN_LISTING`, `AUCTION_CLOSED`, `NEEDS_RELIST`, `ALREADY_LISTED`, `AUCTION_LIMIT_EXCEEDED`, `LEASED_MACHINE`, `SALE_REQUIRES_LIEN_RELEASE`, `MACHINE_IN_USE`, `INSUFFICIENT_CASH` all non-destructive; reserve validated as safe integer; hammer from engine RNG; single registration.

## Finding references

- `UT75-010` — used purchase mints NAV at condition-only resale instead of the engine's realistic basis (Medium).
- `UT75-008` — lien/relist notices passive in observation (Medium).
