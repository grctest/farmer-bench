# Stage 5 — Booking, lead time, and capacity

## Stage verdict

**Partially functional.** There is no invented analyst capacity (correct) and the 0.25 owner-hours are charged in normal seeded state, but requests are not idempotent by day/topic and duplicate calls double-charge the 50,000¢ fee.

## Persona question

Are requests idempotent by day/topic? Is the 1-day lag counted by integer days through `runTick`? Can duplicate requests double-charge? Are 0.25 owner-hours actually deducted?

## Evidence matrix

| Trace element | Evidence (exact symbol, file:line) | Evidence class |
|---|---|---|
| Public tool / action + schema | `get_advice source=market_analyst`; no request-id/day/topic-id argument in fallback schema | source-verified |
| Registration / availability predicate | phase `*` `info-advice.ts:51`; no capacity/prerequisite predicate `registry.ts:498-517` | source-verified |
| Handler | fee check `:119-128`; owner-hour check `:129-141`; charge `:205-224`; `adviceVisits` increment `:249`; no dedupe key | source-verified |
| Engine mutation | ledger/cash/hours/visits `:205-252` | source-verified |
| Scheduler / Night caller | No advice system in `CANONICAL_SYSTEM_ORDER` `tick.ts:26-43`; `runTick` `:80-106` | source-verified |
| Persisted state + invariants | `adviceVisits` counter `state/types.ts:231`; no per-day/topic key; no invariant | source-verified |
| Observation / alert | `adviceVisits` read out by `info-economy.ts:136`; `workedHoursToday` consumed by capacity `capacity.ts:205` | source-verified |
| Ledger / NAV settlement | One balanced posting per call `info-advice.ts:208-224`; no dedupe | source-verified |
| Exact source symbols | `advisedVisitCostCents`, `advisedLagDays`, `assertStateInvariants`, `idempotencyKey`, `normalizeToolArgKeys` | source-verified |

## Full trace

**Public tool / action and exact schema.** `get_advice` takes `source` and `topic` only (fallback JSON). No request id, day, or version is exposed, so the agent cannot itself supply an idempotency token beyond the dispatcher's optional `callId`.

**Registration and availability predicate.** One phase-`*` tool with no `available`/`prerequisite` callback (`registry.ts:498-517`), so opening state, inventory, cash and certifications impose no hidden gate beyond the handler's cash/hour checks. No analyst capacity exists anywhere — correct per the audit question.

**Handler.** Cash check `state.finance.cashCents < visitCostCents` → `INSUFFICIENT_FUNDS` (`info-advice.ts:119-128`); owner-hour check `workedHoursToday + 0.25 > 16` → `NO_OPERATOR` (`:129-141`). Both return state unchanged. On success, the ledger posting (`:205-224`) debits `professional_fees` 50,000 and credits `cash` 50,000; `finance.cashCents` is refreshed from the ledger (`:230-233`); `workedHoursToday` is increased by 0.25 (`:236-244`); `adviceVisits` is incremented (`:249`). **There is no check of an existing request for the same `(yearIndex, day, sourceId, topic)`, and no stored key to check.**

**Engine mutation / integer days.** The 1-day lag is not "counted by integer days through `runTick`" at all — `runTick` (`tick.ts:80-106`) has no advice system and the handler never schedules a future write. Only the label `observedAt` uses `offsetInfoDays(current, -1)` (`:263`; `info-state.ts:224`). So the lead-time mechanic is absent (MA-02).

**Dispatcher idempotency boundary.** `idempotencyKey` (`dispatcher.ts:774-793`) hashes `{name, args, phase, day, yearIndex}` and prefixes `native:${roundsUsed}:` when no `callId` is supplied. Two identical calls in the same round dedupe; a call in the next round gets a new `roundsUsed`, and `end_phase` clears the whole cache (`:1480,1506`). Therefore repeated analyst reads across rounds, phases or days each reach the handler and each charge 50,000¢. This is MA-03.

**Persisted state/invariants.** `adviceVisits` is a per-year label (`state/types.ts:230-231`) that is incremented but **never reset at the year boundary** (MA-09, Low). It has no effect on gating; `assertStateInvariants` does not validate it.

**Observation/alert.** `workedHoursToday` is consumed by `capacityResourcesForState` (`capacity.ts:205`), so the 0.25 h charge has a real capacity effect when `extendedSystems.wellbeing` exists (seeded at `scenario.ts:515-521`). If a legacy state lacks `wellbeing`, both the check (`:129-131`, `?? 0`) and the write (`:236-244`, conditional spread) skip the charge — MA-07 (Medium). `adviceVisits` is surfaced by `info-economy.ts:136` as a read-only count.

**Ledger/NAV settlement.** Each call posts exactly one balanced entry; no path charges the fee and drops the report, since the report is always in the OK envelope (`:254-271`). But the absence of dedupe means a duplicate request is a legitimate second charge rather than a rejection.

## Positive and negative regression scenarios

- **Positive (target state):** Call `get_advice source=market_analyst topic=price` twice on the same day; assert one `professional_fees` posting, `adviceVisits = 1`, and the second call returns the cached observation; assert `workedHoursToday` increased by exactly 0.25 total.
- **Negative (current truth, then guard):** Two calls in different rounds must currently produce two postings and `adviceVisits = 2` (the defect). After the fix, the second call must return `DUPLICATE_ADVICE_REQUEST` (or the cached result) with zero new postings; a call on the next day with the same topic must legitimately charge again; a legacy state without `wellbeing` must still charge 0.25 h.

## Stage findings

MA-03 (High — no day/topic idempotency, double-charge), MA-02 (High — lead time not counted by `runTick`), MA-07 (Medium — conditional owner-hour charge), MA-09 (Low — counter not reset). See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence label

All rows **source-verified**; no dispatcher probe was run, so the double-charge is proven from caller chains and the absence of any dedupe seam, not from a runtime trace.
