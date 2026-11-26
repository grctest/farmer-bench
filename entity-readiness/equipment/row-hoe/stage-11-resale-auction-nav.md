# Stage 11 — Resale, auction and NAV

**Stage verdict:** Partially functional. All evidence `source-verified`; runtime **not re-probed**. Persona: seed 3 / `standard` / canonical opening / 365-day horizon.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `resaleValueAtCondition` prices from persisted condition/hours | `engine/machinery.ts#resaleValueAtCondition:266-278`, `#withRecomputedResale:286-298`, `#realisticResaleValueCents:305-315`, `#machineSaleQuoteCents:1151-1153` | `source-verified` | Effective | Pass — condition once on a stable `fullConditionValueCents` basis, then hours/age appraisal with 0.25 haircut |
| Auction 3% + 15000¢ transport, 4%/yr, 0.4 floor, ±10%, 7500¢ relist | `engine/machinery.ts#AUCTION_COMMISSION_RATE:1107`, `#AUCTION_TRANSPORT_CENTS:1109`, `#AUCTION_MARKET_NOISE_PCT:1112`, `#AUCTION_RELIST_COST_CENTS:1115`, `#AUCTION_AGE_DEPRECIATION_PER_YEAR:1121`, `#AUCTION_MIN_AGE_FACTOR:1123`, `#auctionRealisedGrossCents:1195-1248`, `#auctionSettlement:1300-1319` | `source-verified` | Effective | Pass — all consumed by `tools/registry/machinery-auction.ts:180-198,224,381-421` |
| Private sale / auction / relist consume same condition truth | `tools/registry/machinery.ts#sell_machine:517-630` (`grossCents = machineSaleQuoteCents(machine)` at `:550`); `tools/registry/machinery-auction.ts:148-198,312-425` | `source-verified` | Effective | Pass except used-mint initial basis (`RH-009`) and leased flag (`RH-010`) |
| `postLedgerEntry` posts cash and inventory once | `engine/ledger.ts#postLedgerEntry:132-192`; `engine/effects.ts#applyEffects:104-115`; sale postings `tools/registry/machinery.ts:559-606`, `tools/registry/machinery-auction.ts:232-288` | `source-verified` | Settled | Pass — balanced postings, cash recomputed from ledger at `engine/effects.ts:136` |
| `scoreFarmRun` counts asset or proceeds, never both | `engine/scoring.ts:461-462` (sum of live `machine.resaleValueCents`), `:549,571`; sale removes the machine (`tools/registry/machinery.ts:608-610`, `machinery-auction.ts:283-292`) | `source-verified` | Settled | Pass — no machine, no machinery bucket; no double count |
| Sale guards hold through settlement | `tools/registry/machinery-auction.ts:51-53` (list) and `:148-173` (settle: lien only), `tools/registry/machinery.ts:541-547` (private sale in-use guard) | `source-verified` | Reachable / Effective | Partial — a machine listed free can be bound afterwards and still settled (`RH-018`) |

## Full end-to-end trace

- **Public tool / exact schema:** `sell_machine` (`action: sell`, phase M/A/E, generated schema `machineId`); `list_machine_auction` (`reservePriceCents`/`reserve_price_cents`, `machineId`/`machine_id`); `settle_machine_auction` (`listingId`/`listing_id`/`id`); `relist_machine_auction` (same plus reserve). Schemas from `tools/input-schema-fallbacks.json` for each name; validation `runner/tool-validation.ts:39-71`.
- **Registration / availability:** `auctionToolEntries` spread once at `tools/registry/machinery.ts:634`; `sell_machine` at `:509-633`; name uniqueness asserted at `tools/registry.ts:432-441`.
- **Handler:** `sell_machine` lien/busy guards `:526-547`, quote/settlement `:550-557`, postings `:559-606`; auction list `:35-109`, settle `:121-307`, relist `:312-425`.
- **Engine mutation:** `sellMachine` (`engine/equipment-acquisition.ts:47-68`, `cashAlreadyPosted: true`) removes the asset; auction sets `listing.status` and filters the machine out of the fleet.
- **Scheduler / Night caller:** none — sales are synchronous tool mutations; NAV is read at score time.
- **Persisted state + invariants:** `state.machinery.machines`, `state.machineAuctions`, ledger accounts `cash`, `equipment`, `other_income`, `equipment_disposal_loss`; `assertUniqueIds` covers machine and notice/scheduled ids (`engine/state/invariants.ts:790-844`).
- **Observation / alert:** `get_machinery_status` reports `resaleValueCents`, `saleQuoteCents`, `conditionAtResaleCents`, `bookValueCents` (`tools/registry/machinery.ts:291-299`); `NEEDS_RELIST` and `SALE_REQUIRES_LIEN_RELEASE` notices have no `enablingTool` mapping (`engine/observe-alerts.ts:1495-1550`).
- **Ledger / NAV settlement:** gain/loss splitting at `:557-595`; `auctionSettlement` net of 3% and 15000¢; relist 7500¢ posted to `contractor_expense`/`cash` at `machinery-auction.ts:388-406`.
- **Callers / rollback / duplicates / units:** integer-safe gross validation (`engine/machinery.ts:1206-1223,1304-1311`); `ALREADY_LISTED`, `AUCTION_CLOSED`, `NEEDS_RELIST`, `LEASED_MACHINE` (dead for leased kit, `RH-010`) reject without mutation.
- **Evidence class:** all `source-verified`.

## Finding references

- `RH-009` — used-mint residual overstated (Medium).
- `RH-010` — leased flag not persisted (Medium).
- `RH-018` — auction settlement omits in-use guard (Low).
