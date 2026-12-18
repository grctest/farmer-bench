# Agent Sales Readiness v2 - 33 Elevator buyer ranking farmer

**Lens:** offers ranked by net revenue with caller-supplied basis; competitor occupancy may
not touch the queue or price.
**Run shape:** fixed seed `1`, public tool surface, 365-day season, no forwards, no co-op
equity.
**Verdict: FAIL - the buyer-ranking sales loop is not agent-ready.** The ranking math is
deterministic and partly wired, but in a default run the NPC arena permanently occupies
every receiving day, the rank tool cannot be driven for a crop/quantity, and the
top-ranked buyer's settlement can self-reject on a one-cent reconciliation mismatch.

## Stage documents

| # | Stage | Verdict | One-line result |
|---|-------|---------|-----------------|
| 1 | [Orientation](01-orientation.md) | PARTIAL | Observation exposes slots, handling, freight and standing, but no per-buyer basis/premium ranking; the matrix's capacity read contradicts the booking gate. |
| 2 | [Alternatives](02-alternatives.md) | PARTIAL | `elevatorBuyerAlternatives` is live through `rankHaulDestinations` and sorts by net revenue, but it never chooses the buyer in the haul/settle path. |
| 3 | [Basis rejection](03-basis-rejection.md) | PARTIAL | `settle_elevator` ignores and echoes caller basis/price; `sell_spot` silently drops `basisCentsPerBu`/`premiumCentsPerBu`/`priceCentsPerBu` without an echo. |
| 4 | [Competitor occupancy](04-competitor-occupancy.md) | BROKEN | NPCs book 5,000 bu/day at every destination every day (120% of the shared day), so elevator and spot receiving can never be booked. |
| 5 | [Queue interaction](05-queue-interaction.md) | BROKEN | Occupancy reaches `queuedBu`/`deferredBu` but not `queueWaitHours` unless the queue exceeds one day's capacity; a 4,000-bu queue prices as zero wait. |
| 6 | [Rank tool](06-rank-tool.md) | BROKEN | `get_elevator_matrix` is registered, but its provider schema omits `bushels`/`quantityBu`/`dest`, and the buyers it ranks may be unbookable. |
| 7 | [Realized buyer](07-realized-buyer.md) | BROKEN | The ranked net never equals cash, and `settle_elevator` refuses a legitimate top-ranked sale with `SETTLEMENT_RECONCILIATION_FAILED` (variance 1 cent). |
| 8 | [Settlement and evidence](08-settlement-and-evidence.md) | PARTIAL | Cash, tickets and buyer standing are real engine writes, but the full-year value path is gated by the bugs above and no 365-day replay was run under the compute constraint. |

## Headline findings (full list in [findings-and-fixes.md](findings-and-fixes.md))

1. **P0 - NPC saturation.** `src/farmbench/engine/competitor-arena.ts#elevatorSlots`
   books `min(5,000, 35+20+55+10% of 5,000) = 5,000` bu on every slot. With
   `src/farmbench/tools/registry/logistics.ts#schedule_delivery` adding the same 5,000 to
   each destination's own capacity, `schedule_delivery` returns `SLOT_FULL` at
   `elevator`/`spot_elevator` for any positive load on seed 1, day 1; among grain
   channels only `coop_contract` (6,000 cap) accepts, up to 1,000 bu/day.
2. **P0 - settlement self-reject.** `src/farmbench/tools/registry/logistics.ts`
   `settle_elevator` reconciles a ticket whose shrink line is rounded independently of
   the paid-quantity gross. At `coop_contract` (the top-ranked buyer) 2 of 10 moisture
   levels probed returned `SETTLEMENT_RECONCILIATION_FAILED` with
   `varianceCents: 1`, posting no cash and leaving the lot untouched.
3. **P1 - rank tool unreachable/dishonest.** `get_elevator_matrix` is registered, but
   `src/farmbench/tools/registry.ts#readToolArgKeys` strips `bushels`, `quantityBu`
   and `dest` from its provider schema, so the documented crop/quantity mode returns
   `VALIDATION_ERROR {bushels: 0}` or an additional-properties error. For 500 bu corn
   the ranking puts `direct_csa` first, `sell_spot`'s `scheduleHaul` branch books it,
   and `schedule_delivery` returns `SLOT_FULL` (2,000 cap vs 5,000 NPC booked) with no
   destination override on `sell_spot`.

## Method and limits

- All 60 non-test `lat.md` documents and `README.md` were read first; no `plans/`,
  `deferred/`, `lat.md/tests/**` or cache docs were read.
- Evidence is file/symbol pairs with live-caller chains, plus fixed-seed
  (`--seed 1`) probes run through `createRun`/`createSession`/`invokeTool` on the
  public dispatcher surface. Probe scripts are quoted in
  [findings-and-fixes.md](findings-and-fixes.md).
- No test suite, golden test or full 365-day replay was executed: the operator
  forbids it for compute reasons. A full-year claim below is either code-proven
  (constant over the clock) or explicitly marked as a per-call probe.
