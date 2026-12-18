# Stage 5 - Booking, lead time and capacity

**Result: Partially functional.** Requests are deduplicated per source/topic/
subject/day, the 1-day lag is integer days applied by `runTick`'s Night pass,
and 0.25 owner-hours are charged. But three defects break the booking contract:
the request identity is subject-blind (MA-101), the owner-hours seam never
resets (MA-102), and the 24-entry key/queue caps silently evict paid requests
(MA-103).

## Evidence matrix

| # | Claim | Evidence class | Anchor | Verdict |
|---|---|---|---|---|
| 5.1 | Requests are idempotent by source/topic/subject/day through `adviceRequestKey`; for crop-scoped topics the subject is part of the key. | source-verified | `src/farmbench/engine/market-advice.ts#adviceRequestKey` lines 153-162; `src/farmbench/tools/registry/info-advice.ts` lines 473-487 | Pass |
| 5.2 | A duplicate request is refused before the fee posts (committed test MA-03). | source-verified + committed-artifact | `src/farmbench/tools/registry/info-advice.ts` lines 481-487; `tests/unit/entity-readiness/contractors-market-analyst.test.ts` lines 227-236 | Pass |
| 5.3 | The pending request id and `signalRef` ignore the subject: `adviceRequestId(sourceId, topic, current)`. Two same-day crop-scoped requests (e.g. price corn and price soybean) therefore produce two pending entries with the *same* id and signalRef, which `assertAdviceState` rejects as duplicate ids. The second legitimate call fails with `VALIDATION_ERROR`/`INVARIANT_VIOLATION`, and delivery could retain only one subject. | source-verified | `src/farmbench/engine/market-advice.ts` lines 144-150, 330-343; `src/farmbench/tools/registry/info-advice.ts` lines 711-714; `src/farmbench/engine/state/invariants-extra.ts` lines 1486-1495; `src/farmbench/runner/dispatcher.ts` lines 1618-1639 | Fail (MA-101, High) |
| 5.4 | The 1-day lag is integer days: `advisedLagDays` returns a non-negative integer and `addInfoDays` rejects anything else. | source-verified | `src/farmbench/engine/info-subscriptions.ts` lines 194-208; `src/farmbench/engine/info-state.ts` lines 319-329; `src/farmbench/engine/market-advice.ts` lines 326-329 | Pass |
| 5.5 | Delivery is by `runTick` at Night: `advanceAdviceNight` sits in the Night finance composer and resolves `dueAt <= current`. | source-verified | `src/farmbench/engine/finance-system.ts` line 185; `src/farmbench/engine/market-advice.ts` lines 355-368; `src/farmbench/engine/tick.ts#runTick` lines 83-120 | Pass |
| 5.6 | No analyst capacity is invented: the only capacity is the shared owner-hours budget; there is no per-source slot count. The gate hard-codes 16 hours while the catalog owner-operator band is 12. | source-verified | `src/farmbench/tools/registry/info-advice.ts` lines 499-510; `src/farmbench/engine/labor.ts#OWNER_OPERATOR_BANDS` lines 522-525; `src/farmbench/catalog/data/labour/labour.json` | Pass (no invented capacity), see MA-117 |
| 5.7 | 0.25 owner-hours are deducted into both `wellbeing.workedHoursToday` and `infoNetwork.adviceOwnerHoursToday`. | source-verified | `src/farmbench/tools/registry/info-advice.ts` lines 682-693, 705-706; `src/farmbench/engine/market-advice.ts#chargeAdviceHours` lines 172-196 | Pass |
| 5.8 | `infoNetwork.adviceOwnerHoursToday` is never reset: Night resets `wellbeing.workedHoursToday` to 0 but not this seam, and `adviceOwnerHoursToday` takes `max()` of the two, so yesterday's total persists forever. | source-verified | `src/farmbench/engine/labor-system.ts#advanceOwnerWellbeingTick` lines 381-425 (reset at 423); `src/farmbench/engine/market-advice.ts` lines 165-169; no reset writer for the seam (grep) | Fail (MA-102, High) |
| 5.9 | Consequence: after 64 analyst reads in a season (16h / 0.25h) every further read returns `NO_OPERATOR` with `limitHours: 16`, presented as a daily limit. | source-verified (source-derived arithmetic) | `src/farmbench/tools/registry/info-advice.ts` lines 499-510; `src/farmbench/engine/market-advice.ts` lines 165-169 | Fail (MA-102, High) |
| 5.10 | The pending queue is capped at 24 and silently slices the oldest request; `adviceRequestKeys` is a separate 24-entry list sliced independently. A 25th paid request posts its fee while the oldest paid request is dropped and can never be delivered. | source-verified | `src/farmbench/tools/registry/info-advice.ts` lines 707-722; `src/farmbench/engine/market-advice.ts` lines 53-55 | Fail (MA-103, High) |
| 5.11 | Because weather requests append to the shared key list but not to the market pending list, 24 later weather reads can evict a still-pending market key; re-buying that topic then creates a duplicate pending id or a second charge for the same information. | source-verified | `src/farmbench/tools/registry/info-advice.ts` lines 480, 707-722; `src/farmbench/engine/market-advice.ts` lines 53-55 | Fail (MA-103, High) |

## Full trace

1. **Public surface.** `get_advice {source, topic, crop_id}` - no booking id and
   no cancel action.
2. **Registration/availability.** Phase `*`, no state gate; `availableToolsForState`
   does not filter it.
3. **Handler.** Validate source/topic/crop -> build `requestKey` -> duplicate
   check -> cash check -> owner-hours check -> observation -> ledger -> pending ->
   hours -> persist (`src/farmbench/tools/registry/info-advice.ts` lines 345-728).
4. **Engine mutation.** Ledger posting; `pendingAdviceRequests` (or
   `weatherSignalRequests`), `adviceRequestKeys`, `adviceReads`,
   `adviceOwnerHoursToday` and `adviceVisits`.
5. **Scheduler/Night caller.** `advanceAdviceNight` removes delivered requests
   and writes `deliveredSignals`/`lastPriceSignal`.
6. **Persisted state and invariants.** `assertAdviceState` caps keys and pending
   at 24, requires unique keys and unique pending ids, and bounds counters
   (`src/farmbench/engine/state/invariants-extra.ts` lines 1482-1561). The
   dispatcher runs the hub after every non-read-only call
   (`src/farmbench/runner/dispatcher.ts` lines 1618-1639).
7. **Observation/alert.** `pendingAdvice` lists the market queue with `dueAt`
   and source terms; alerts cover expiring reads and signals
   (`src/farmbench/engine/observe.ts` lines 4205-4218).
8. **Ledger/NAV settlement.** The fee posts once per committed successful
   request; the queue eviction does not refund it.
9. **Repeat.** A second read on a later day works until the cumulative owner-hours
   ratchet blocks it.

## Findings in this stage

- **MA-101 (High)** - subject-blind advice identity.
- **MA-102 (High)** - owner-hours seam never resets.
- **MA-103 (High)** - bounded stores evict paid requests and can desync.
- **MA-117 (Low)** - the advice owner-hours gate hard-codes 16 instead of the
  published 12-hour owner-operator band.

## Gate summary

| Gate | Verdict |
|---|---|
| Exposed | Pass |
| Reachable | Pass |
| Executed | Pass (handler staging + Night delivery) |
| Effective | Partial |
| Observable and recoverable | Partial (eviction is silent; no cancel) |
| Settled and durable | Partial (fee durable, queue not loss-free) |
| Repeatable and economical | Fail after 64 reads (MA-102) |

## Stage verdict

Partially functional. The basic booking and integer lag are correct, but the
capacity seam leaks across days and the bounded stores are not loss-free; the
subject-blind request id also makes a documented multi-crop use impossible.

Runtime status: **not re-probed** - no dispatcher probe, test run or live provider was authorized.
