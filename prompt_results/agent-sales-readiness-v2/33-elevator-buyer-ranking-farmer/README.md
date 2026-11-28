# The elevator buyer ranking farmer — agentic readiness audit (current-source re-run)

**Verdict: ready with caveats.** Offers are ranked on net revenue by a live helper with multiple callers, competitor occupancy changes the shared receiving queue, and engine basis/premium drive the realised price. Caller-supplied basis is never honoured. Open gaps: an explicit `dest` can bypass the ranking winner in `haul_load`/`settle_elevator`; the rank helper is not a directly callable tool; and no committed reference ties the ranked buyer to realised cash.

## Method and evidence labels

Docs-first grounding: root `README.md` plus non-test `lat.md` docs — `events-markets#Supply shocks and competitors`, `community-welfare#Counterparty reputation`, `marketing-channels#Elevator and freight`, `tools#Tool registry`. Persona: fixed seed `--seed 1`, enumerate buyers, try to inject basis, rely on engine basis/freight, check a competitor filling capacity, confirm the top buyer pays.

- **source-verified** — file opened, symbol and live-caller chain traced in current `src/`.
- **committed-artifact** — published JSON scenario inspected, not executed.

No live model and no dispatcher run (would write artifacts outside the assigned folders); no runtime price delta is claimed.

## Stage index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Matrix exposes basis, premium, freight, queue and capacity per buyer. |
| 2. Alternatives | [stage-2-alternatives.md](stage-2-alternatives.md) | `elevatorBuyerAlternatives` ranks on net revenue with live callers. |
| 3. Basis rejection | [stage-3-basis-rejection.md](stage-3-basis-rejection.md) | Caller basis/premium ignored; engine overrides are state-derived. |
| 4. Competitor occupancy | [stage-4-competitor-occupancy.md](stage-4-competitor-occupancy.md) | NPC slots lengthen the quoted queue and reduce net revenue. |
| 5. Queue interaction | [stage-5-queue-interaction.md](stage-5-queue-interaction.md) | Queue idle cost feeds ranking and settlement cash. |
| 6. Rank tool | [stage-6-rank-tool.md](stage-6-rank-tool.md) | Exposed as `get_elevator_matrix`, not as `rankHaulDestinations`. |
| 7. Realized buyer | [stage-7-realized-buyer.md](stage-7-realized-buyer.md) | Caller `dest` can bypass the ranking winner. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Real cash/standing effect; no ranking reference scenario. |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | F-01…F-04 with symbol-level fixes. |

## Cross-cutting source facts (source-verified)

- `elevatorBuyerAlternatives` (`engine/elevator.ts:585-664`) sorts by net revenue desc, wait asc, buyerId asc (`:658-663`).
- `rankHaulDestinations` (`tools/registry/logistics.ts:435`) callers: `get_elevator_matrix` (`:798`), `haul_load` (`:950`), `settle_elevator` (`:1444`), `sell_spot` (`markets-tool-sell-spot.ts:247`), `storage.ts:1213`.
- Competitor slots `createCompetitorSystem` (`engine/competitor-arena.ts:159-229`) → `competitorQueueBuForDay` (`logistics.ts:282`) → ranking (`:485-518`) and booking caps (`:644,1234`).
- Basis/premium from `engineBuyerTermsOverrides` (`:322-344`), `BUYER_BASIS_CENTS_PER_STANDING_POINT = 2` (`:347`), `deriveBuyerTerms` (`:354-383`).
- Realised price `destinationRealizedPriceCents` (`engine/elevator.ts:1148-1178`) live at `logistics.ts:812,1452`.
