# Stage 4: Settlement

Trace grade discounts, shrink, drying credits, cracked/mixing/inspection dockage, mycotoxin, malting/IP value and one inventory/cash posting; compare outlet gate parity.

**Stage verdict: Partially functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`settle_elevator` (logistics.ts M/A/E) and `sell_spot` (sell-spot.ts E); `settledLotPriceCents` (market-sale-paths.ts:205) shared across outlets.

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Exposed | logistics.ts; markets-tool-sell-spot.ts | source-verified | Pass |
| Executed | logistics.ts#settledLotPriceCents:1627; buildSettlementTicket:1838 | source-verified | Pass |
| Caller-price integrity | logistics.ts:1951-1955 ignoredArgs | source-verified | Pass |
| Effective | gradeDiscountFromPriceCents→logistics.ts:1735 | source-verified | Pass |
| Settled/durable | sellSpotLot inventory decrement | source-verified | Pass |
| Dead seam | elevator.ts#elevatorSettlementWithReputation:1198 | source-verified | V30-01 |

## Complete trace

- **Public tool/action and schema:** `settle_elevator` (M/A/E), `sell_spot` (E); compare `settle_specialty_contract`, `sell_direct`, `sell_product` gates.
- **Registration and availability predicate:** Require a hauled/staged lot at the elevator; lien release enforced by `lienSaleGuard` (logistics.ts:1370).
- **Handler / dispatcher validation & normalization:** Caller `priceCentsPerBu`/basis/premium are ignored for lot sales (logistics.ts:1466-1473) and echoed in `ignoredArgs`.
- **Engine mutation:** `buildSettlementTicket` produces one ticket; `sellSpotLot` decrements inventory and posts cash once.
- **Scheduler / Night caller:** No duplicate settlement at Night.
- **Persisted state and invariants:** Lot quantity and value reconciled to the ticket.
- **Observation / alert / recovery:** `ignoredArgs` disclose caller marks; `ELEVATOR_REJECTED` gives enabling tools.
- **Ledger / NAV settlement:** One cash posting per lot sale.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Findings raised here

- V30-01 — see [findings-and-fixes.md](findings-and-fixes.md).

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
