# Stage 13 — Invariants, guard paths and 365-day durability

## Question

Does `assertStateInvariants` hold after advice, fee and sale, after `runTick`
and across the year boundary? Do insufficient-cash, stale, wrong-phase and
duplicate paths fail safely? Does a fixed-seed 365-day run using the analyst
reach terminal state without harness faults or money minting?

## Result

Gate **Settled and durable: pass in source**. Gate **Repeatable: not
re-probed** for the 365-day run. Evidence class: `source-verified`.

### Invariants covering analyst state

- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` is called
  by `runTick` (`src/farmbench/engine/tick.ts`, default `validate: true`) and
  on persisted reads.
- `src/farmbench/engine/state/invariants-sensing-marketing-water.ts#assertInfoNetworkExtendedState`
  bounds `infoNetwork.subscriptions` (≤ 32 strings) and `adviceReads`
  (≤ `MAX_ADVICE_READS = 16`), rejects duplicate read ids, and requires
  non-empty `id`/`sourceId`/`topic`, finite `value`, finite non-negative
  `errorBand`, bounded `minTempC` (−100..70) and valid calendar dates.
- `src/farmbench/engine/state/invariants-extra.ts#assertAdviceState` bounds
  `adviceRequestKeys` and `pendingAdviceRequests` (≤ 24), rejects repeated
  keys, validates each pending/weather request (`pendingAdviceRequestInvalid`
  plus a unique composite identity), validates `lastPriceSignal` and every
  `deliveredSignals` entry (`priceSignalInvalid`), and enforces non-negative
  integer/safe values on `adviceVisits`, `adviceOwnerHoursToday` and
  `lastAdviceYearIndex`.
- The ledger must balance (`assertLedgerBalanced`) and cash must equal
  `finance.cashCents`; the analyst fee is a balanced two-leg posting and
  `finance.cashCents` is rewritten from the ledger, so the invariant holds at
  the same tick.

### Guard paths

| Path | Result | Evidence |
|---|---|---|
| Insufficient cash | `INSUFFICIENT_FUNDS` before ledger; state unchanged | `info-advice.ts` |
| Owner-hour cap | `NO_OPERATOR` before ledger; state unchanged | `info-advice.ts` |
| Duplicate request | `DUPLICATE_ADVICE_REQUEST` before ledger; state unchanged | `info-advice.ts` |
| Stale read/signal | `STALE_ADVICE` before any mutation | `info-advice.ts`, `market-advice.ts` |
| Wrong phase | impossible: `phase: '*'` | `isToolAvailableInPhase` |
| Unknown source/topic/crop | specific codes before ledger | `info-advice.ts` |
| Re-read delivered signal | pure read; state unchanged | `info-advice.ts` |
| Sale with unknown/stale signal | `UNKNOWN_ID`/`STALE_ADVICE`; state unchanged | `markets-tool-sell-spot.ts` |

### Year boundary

- `addInfoDays` wraps day 365 to `{yearIndex: y+1, day: 1}`;
  `compareInfoDates` compares absolute days, so a pending request due in the
  new year resolves on its due date.
- `resetAdviceVisitsForYear` 0-bases `adviceVisits` when the year changes;
  `lastAdviceYearIndex` is validated as a non-negative safe integer.
- No `advice` state is keyed only by bare `day` for a duplicate check: keys
  include `yearIndex`.

### 365-day durability

- No live fixed-seed 365-day dispatcher run was executed in this pass, so
  "reaches terminal state without harness faults" is **not** claimed as
  `runtime-probed`.
- Source-visible risk: the 24-entry pending/key caps (F3). A 365-day season
  issuing more than 24 undelivered requests (all 13 topics in one day from
  multiple sources, or many same-day reads) will silently evict earlier
  requests while their fees remain posted.

### Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| `assertStateInvariants` covers advice state | `assertInfoNetworkExtendedState`, `assertAdviceState` | source-verified | pass |
| Invariants hold after fee | balanced postings, cash recomputed | source-verified | pass |
| Invariants hold after sale | sale tool uses standard ledger posting | source-verified | pass |
| Invariants hold after `runTick` | `tick.ts` default validate | source-verified | pass |
| Year-boundary wrap | `addInfoDays`, `compareInfoDates` | source-verified | pass |
| Guard paths fail safe | all guards precede ledger | source-verified | pass |
| 365-day terminal run | not executed | — | not re-probed |

## Trace record

- Public tools: `get_advice`, `sell_spot`, `sign_marketing_contract`,
  `price_hta`.
- Handler: `infoAdviceToolEntries`; engine `market-advice.ts`.
- Night caller: `finance-system.ts#advanceAdviceNight`.
- Invariants: `state/invariants.ts#assertStateInvariants` →
  `invariants-sensing-marketing-water.ts`,
  `invariants-extra.ts#assertAdviceState`.
- Evidence: `source-verified`; no runtime probe.

## Status

Invariant and guard coverage passes in source; the fixed-seed 365-day
durability remains unprobed, and the pending/key cap is a latent durability
defect (F3).

