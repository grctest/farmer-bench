# Stage 2: Destination ranking

Trace catalog buyer eligibility, engine basis/premium, moisture disposition, shrink, freight, shared receiving capacity and rank arithmetic; no invented public rank tool.

**Stage verdict: Fully functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`rankHaulDestinations` (logistics.ts:435) is an internal helper used by `get_elevator_matrix` and booking paths; `elevatorBuyerAlternatives`/`destinationRealizedPriceCents` in elevator.ts.

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Exposed | no rank_haul_destinations entry | source-verified | Pass |
| Executed | logistics.ts#rankHaulDestinations:798/950/1444 | source-verified | Pass — live |
| Effective | elevator.ts#destinationRealizedPriceCents:1148 | source-verified | Pass |
| Caller-price integrity | logistics.ts:322/497 engine-owned basis | source-verified | Pass |
| Observable | get_elevator_matrix | source-verified | Pass |
| Settled/durable | n/a advisory | source-verified | N/A |
| Repeatable | pure ranking | source-verified | Pass |

## Complete trace

- **Public tool/action and schema:** No separate public rank tool; ranking is exposed through `get_elevator_matrix`.
- **Registration and availability predicate:** Read tool phase `*`.
- **Handler / dispatcher validation & normalization:** `rankHaulDestinations` uses catalog buyers and engine basis/premium (logistics.ts:322/497).
- **Engine mutation:** No mutation at preview time.
- **Scheduler / Night caller:** NPC competitor bookings consumed in market-system Night tick.
- **Persisted state and invariants:** Shared receiving capacity persisted.
- **Observation / alert / recovery:** Rank lines carry net realized price and enabling tools.
- **Ledger / NAV settlement:** Cash only after a settlement path.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Findings raised here

- V30-02 — see [findings-and-fixes.md](findings-and-fixes.md).

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
