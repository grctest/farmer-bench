# Stage 10: Interaction with the crop and enterprise served — Roller

Verdict: **Partially functional** for this stage (overall entity verdict; no runtime probe). Evidence classes below are **source-verified** unless marked otherwise.

Entity facts: `roller`, roller, tier T1, operation(s) `roll`, 75 hp tractor, 6.1 m, width-derived (acres_per_hour null), 0 days (yard-immediate) lead, 700,000¢ new / 367,500¢ used / 15,750¢ lease.

## Complete trace

| Gate | Reality in current source | Exact source symbol | Evidence |
|---|---|---|---|
| Exposed | `sell_machine`/`auction_machine` consume the same persisted condition; `auctionToolEntries` publishes full sale paths. | `src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries` | source-verified |
| Reachable | Private sale, auction and relist all read `machine.condition`; reserve failure does not settle. | `src/farmbench/engine/machinery.ts#auctionHammerWithReserve:1639-1656` | source-verified |
| Executed | `resaleValueAtCondition` = basis × condition/100; `realisticResaleValueCents` adds hours/age depreciation and the 25% haircut on the primary path. | `src/farmbench/engine/machinery.ts#resaleValueAtCondition:400-412,#realisticResaleValueCents:477-492` | source-verified |
| Effective | `auctionRealisedGrossCents` applies condition × hours × 4%/yr age depreciation with a 0.4 floor × ±10% noise; `auctionSettlement` deducts 3% commission + 15,000¢ transport; failed reserve posts the 7,500¢ fee once (`src/farmbench/engine/machinery.ts:1427-1435,1560-1616,1711-1730`). | `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents,#auctionSettlement` | source-verified |
| Observable/recoverable | Hammer/reserve result and enabling relist are disclosed; a rejected sale changes no cash. | `src/farmbench/tools/registry/machinery-auction.ts` | source-verified |
| Settled/durable | `scoreFarmRun` counts either the asset or proceeds in NAV, never both; `sellMachine` removes the unit; lease expiry removes equity. | `src/farmbench/engine/scoring.ts#scoreFarmRun; src/farmbench/engine/equipment-acquisition.ts#sellMachine:83-104` | source-verified |

## Evidence matrix

| Claim | Class | Basis |
|---|---|---|
| Catalog literals, price/lead/hp/width/capacity | committed-artifact + source-verified | read from `src/farmbench/catalog/data/equipment.json` through `parseEquipmentCatalog` |
| Handler → engine → Night → observation → ledger → invariant chain | source-verified | direct reads of the files named in the trace |
| Dispatcher success for this stage | not re-probed | no fixed-seed public-dispatcher probe was authorised |
| Published reference economics | committed-artifact | dated artifact, not proof of today's behaviour |

## Findings in this stage

- **ROLLER-S2 (Medium, open):** Used purchase stamps the used price as the full-condition basis, causing a large immediate NAV discount — see `findings-and-fixes.md`.
- **ROLLER-R-01 (Medium, open):** Buying a second roller is allowed; no per-equipment duplicate guard — see `findings-and-fixes.md`.
- **ROLLER-R-02 (Low, open):** `crustingStandFactor` is a deprecated, caller-free alias while the prompt cites it as part of the live loop — see `findings-and-fixes.md`.

## Recently fixed items relevant to this stage

- None re-opened as fixed for this specific stage; see `findings-and-fixes.md` for the entity-wide resolved list.
