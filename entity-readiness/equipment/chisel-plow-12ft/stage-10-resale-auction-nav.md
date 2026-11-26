# Stage 10 — Resale, auction and NAV

**Verdict: Partially functional.** Condition/hours/age/noise/commission/transport/relist math is live and single-post. The opening fleet unit prices from its 600,000¢ anchor correctly, but a no-kind calibration can inflate that anchor for free and leased kit escapes the auction guard.

## Evidence matrix

| Material claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `resaleValueAtCondition` from real condition/hours against 600,000¢ anchor | `machinery.ts#fullConditionValueCents:256`, `#resaleValueAtCondition:266`, `#realisticResaleValueCents:305`; `equipment.json:931-935` | source-verified | Effective | Pass |
| Auction: 3% commission, 15,000¢ transport, 4%/yr with 0.4 floor, ±10% noise, 7,500¢ relist | `machinery.ts:1107-1123,1195-1248,1300-1319`; `auction.ts:388-405` | source-verified | Executed | Pass |
| `scoreFarmRun` counts implement and receivable in NAV; 0.75 forced-liquidation machinery haircut | `scoring.ts:461-462,488,658`; `auction.ts:226-268` | source-verified | Settled | Pass |
| Lease return removes the asset | `obligations-night.ts#machineryLeaseNight:335-383` | source-verified | Effective | **Fail (CP12-006)** |
| No sale posts twice across tick/year boundary | `auction.ts:131-147,199-222,280-295`; `machinery.ts:541-547` (`MACHINE_IN_USE`), `sell_machine` removal at `:608-610` | source-verified | Durable | Pass |
| No caller price can override sale/settlement | `auction.ts:174-198` (engine RNG + state book), `machinery.ts:550-552` | source-verified | Effective | Pass |
| Free condition mint changes NAV without ledger | `machinery-logistics.ts:64-74`; `machinery.ts:286-297` | source-verified | Settled | **Fail (CP12-001)** |

## Full trace

- **Public tool/action + schema.** `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction` (`domain: machinery`, `phase: M/A/E`, orders 45/45.5/45.6/45.7; `machinery.ts:511`, `auction.ts:29,115,321`). Generated schemas admit `machineId`, `reservePriceCents`, `listingId`/`id` (`input-schema-fallbacks.json` keys). No caller price key is admitted on the sale path.
- **Registration/availability predicate.** `auctionToolEntries` spread once at `machinery.ts:634`; `TOOL_BY_NAME` uniqueness guard; no duplicate sale outlet (direct sale and auction share the same `auctionSettlement` helper and `machineBookValueCents`).
- **Dispatcher path.** Standard; `settle_machine_auction` reads `context.seed` (or `'farmbench'` fallback) for the `machinery.auction` RNG stream; no caller price.
- **Handler.** `sell_machine` checks lien and `boundMachineIds`, quotes `machineSaleQuoteCents`, settles `auctionSettlement`, posts cash/equipment/gain/loss once, then `sellMachine` removes the asset with `cashAlreadyPosted`. `list_machine_auction` refuses leased/in-use/duplicate-open listings; `settle_machine_auction` draws `auctionRealisedGrossCents`, checks reserve, posts once or marks `not_sold`; `relist_machine_auction` charges 7,500¢ and sets `relisted`.
- **Engine mutation.** `sellMachine` (`equipment-acquisition.ts:47-68`) filters the machine out; `withRecomputedResale` keeps NAV basis consistent; listings change status in `machineAuctions`.
- **Scheduler/Night caller.** No Night settlement for auctions (tool-driven); `machineryLeaseNight` is the only Night machinery money path.
- **Persisted state + invariants.** `machinery.machines`, `machineAuctions`, `ledger`, `finance.cashCents`, `receivables`; invariants enforce unique IDs, non-negative integers, ledger balance, and `assertNoCatalogReferences`.
- **Observation/alert.** `get_machinery_status` exposes `saleQuoteCents`, `fullConditionValueCents`, `conditionAtResaleCents`, `bookValueCents`, `estimatedAgeYears` (`machinery.ts:291-299`) so the agent can verify the auction math before committing.
- **Ledger/NAV settlement.** Direct sale posts cash debit/cash credit via `applyEffects` and removes `equipment` at book value; auction posts the same shape with 3% commission and 15,000¢ transport netted from proceeds; `scoreFarmRun` machinery bucket at `scoring.ts:461-462`, receivables at `:488`; forced-liquidation machinery haircut 0.75 at `:658`.
- **Evidence class:** source-verified; no runtime probe. Published reference profit figures are committed-artifact only and are not used as entity-level economic proof.

## Gaps carried forward
CP12-001 (Critical), CP12-006 (High). See `findings-and-fixes.md`.
