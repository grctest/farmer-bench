# The elevator buyer ranking farmer — agentic readiness audit (v2 re-check)

**Verdict: ready with caveats.** Offers are ranked on net revenue through a live helper with four callers, competitor occupancy changes the shared receiving queue, and engine basis/premium drive the realised price. Caller-supplied basis is not honoured. The main gap is that an explicit `dest` argument can bypass the ranking winner in `haul_load` and `settle_elevator`, so the top-ranked buyer is not guaranteed to receive the grain.

## Method and evidence labels

- Grounded in `README.md` and non-test `lat.md` docs (`events-markets`, `community-welfare`, `marketing-channels`, `validity-evidence`, `agent-readiness`).
- All claims are **source-verified** by opening cited files and tracing live callers. No fixed-seed dispatcher probe was completed (environment EIO; see prompt 29 README); no result is fabricated.

## Stage index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Matrix exposes basis, premium, freight, queue and capacity per buyer. |
| 2. Alternatives | [stage-2-alternatives.md](stage-2-alternatives.md) | `elevatorBuyerAlternatives` ranks on net revenue and has four live callers. |
| 3. Basis rejection | [stage-3-basis-rejection.md](stage-3-basis-rejection.md) | Caller basis/premium ignored; engine overrides are state-derived. |
| 4. Competitor occupancy | [stage-4-competitor-occupancy.md](stage-4-competitor-occupancy.md) | NPC slots lengthen the quoted queue and reduce net revenue. |
| 5. Queue interaction | [stage-5-queue-interaction.md](stage-5-queue-interaction.md) | Queue idle cost feeds the buyer ranking and settlement. |
| 6. Rank tool | [stage-6-rank-tool.md](stage-6-rank-tool.md) | Exposed as `get_elevator_matrix`, not as `rankHaulDestinations`. |
| 7. Realized buyer | [stage-7-realized-buyer.md](stage-7-realized-buyer.md) | Caller `dest` can bypass the ranking winner. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Real cash/standing effect; no ranking reference scenario. |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | F-01…F-04 with symbol-level fixes. |

## Cross-cutting source facts

- `elevatorBuyerAlternatives` (`src/farmbench/engine/elevator.ts:585-664`) sorts by `netRevenueCents` desc, `queueWaitHours` asc, `buyerId` asc (`:658-663`).
- Live callers of `rankHaulDestinations` (`tools/registry/logistics.ts:435-527`): `get_elevator_matrix` (`:798`), `haul_load` (`:950`), `settle_elevator` (`:1444`), `sell_spot` (`tools/registry/markets-tool-sell-spot.ts:247`).
- Competitor slots: `createCompetitorSystem` (`engine/competitor-arena.ts:159-229`) writes `elevatorSlots` at `:218-223`; `competitorQueueBuForDay` (`logistics.ts:282-290`) feeds ranking at `:485-518` and booking caps at `:643,1233`.
- Basis/premium derivation: `engineBuyerTermsOverrides` (`logistics.ts:322-344`), `BUYER_BASIS_CENTS_PER_STANDING_POINT = 2` (`:347`), `deriveBuyerTerms` (`:354-383`).
- Realised price: `destinationRealizedPriceCents` (`engine/elevator.ts:1148-1178`), called at `logistics.ts:812-817,1452-1457`.
