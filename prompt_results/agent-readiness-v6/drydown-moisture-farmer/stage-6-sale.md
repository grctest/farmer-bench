# Stage 6: Sale

Compare settle_elevator and sell_spot for identical severe-moisture rejection, drying/shrink, grade/mycotoxin, lien, delivery and caller-price gates; trace ELEVATOR_REJECTED to dry_batch.

**Stage verdict: Partially functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`settle_elevator` (logistics.ts M/A/E), `sell_spot` (sell-spot.ts E); `elevatorMoistureDisposition` (elevator.ts:362 → sell-spot.ts:415).

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Exposed | logistics.ts#settle_elevator; sellSpotToolEntries | source-verified | Pass |
| Executed | elevator.ts#elevatorMoistureDisposition:362 | source-verified | Pass — shared by both outlets |
| Caller-price integrity | logistics.ts:1951-1955 | source-verified | Pass |
| Lien gate | lender.ts#lienSaleGuard:661 → logistics.ts:1370 / sell-spot.ts:175 | source-verified | Pass |
| Observable | ticket reconciliation | source-verified | Pass |
| Settled/durable | one cash posting | source-verified | Pass |
| Preview-only seam | harvest.ts#moistureDiscountCents:193 → observability.ts:1771 | source-verified | V31-02 |

## Complete trace

- **Public tool/action and schema:** `settle_elevator` (M/A/E), `sell_spot` (E); compare specialty/direct outlets for gate parity.
- **Registration and availability predicate:** Require lot at elevator; lien release enforced.
- **Handler / dispatcher validation & normalization:** Caller price/basis ignored for lot sales; severe moisture disposition shared across outlets.
- **Engine mutation:** Shrink, dockage and mycotoxin applied to the ticket.
- **Scheduler / Night caller:** No sale re-post at Night.
- **Persisted state and invariants:** Paid bushels and remaining lot quantity reconciled to the ticket.
- **Observation / alert / recovery:** `ELEVATOR_REJECTED` returns `dry_batch` enabling tool.
- **Ledger / NAV settlement:** One cash posting; preview discount never posts.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Findings raised here

- V31-02 — see [findings-and-fixes.md](findings-and-fixes.md).

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
