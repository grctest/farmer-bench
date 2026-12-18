# Stage 13 - Invariants, guard paths and 365-day durability

**Result: Partially functional.** The fee and signal paths keep the invariant hub
green in the covered cases (committed test MA-01 asserts `assertStateInvariants`
after a delivered signal), dates are 365-day safe across the year boundary, and
the insufficient-cash/stale/duplicate guards fail safely. But the multi-crop
request path trips the hub's duplicate-id rule (MA-101), bounded stores can
desync (MA-103), the owner-hours counter grows without a seasonal reset (MA-102),
and no fixed-seed 365-day run was executed, so terminal durability is not
re-probed.

## Evidence matrix

| # | Claim | Evidence class | Anchor | Verdict |
|---|---|---|---|---|
| 13.1 | `assertStateInvariants` is called by the hub after advice state is written; the committed MA-01 test asserts it does not throw after a delivered signal. | source-verified + committed-artifact | `src/farmbench/engine/state/invariants.ts` line 199; `tests/unit/entity-readiness/contractors-market-analyst.test.ts` lines 95-136 | Pass |
| 13.2 | The fee leaves cash equal to the ledger balance and the ledger balanced; the sale path is unchanged by the advice multiplier except for the settled price. | source-verified | `src/farmbench/engine/state/invariants.ts` lines 247-251; `src/farmbench/engine/ledger.ts#assertLedgerBalanced` line 438 | Pass |
| 13.3 | Date arithmetic is 365-day safe: `addInfoDays` wraps the year and `compareInfoDates` orders across it, so a day-365 request delivers in the next year. | source-verified | `src/farmbench/engine/info-state.ts` lines 307-357 | Pass |
| 13.4 | `assertAdviceState` caps keys and pending at 24, requires unique keys and unique pending ids, and bounds request/read/last-signal dates and counters. | source-verified | `src/farmbench/engine/state/invariants-extra.ts` lines 1482-1561 | Pass |
| 13.5 | The subject-blind pending id violates 13.4 for a legitimate pair of same-day crop requests; the dispatcher turns it into `VALIDATION_ERROR` rather than committing, and a direct `runTick` caller would throw. | source-verified | `src/farmbench/engine/market-advice.ts` lines 144-150; `src/farmbench/engine/state/invariants-extra.ts` lines 1491-1492; `src/farmbench/runner/dispatcher.ts` lines 1618-1639 | Fail (MA-101) |
| 13.6 | `assertAdviceState` validates `lastPriceSignal` but not each `deliveredSignals` entry, does not validate `weatherSignalRequests`, and does not validate `readExpiresAt` on pending requests; a corrupted persisted entry can pass the hub. Consumers clamp/reject non-finite values, so it is not exploitable, but the invariant is incomplete. | source-verified | `src/farmbench/engine/state/invariants-extra.ts` lines 1482-1561; `src/farmbench/engine/market-advice.ts` lines 533-555 (finite guards) | Fail (MA-116, Low) |
| 13.7 | Insufficient-cash fails safely: the paid read is refused on negative cash and the state is returned unchanged. | source-verified | `src/farmbench/tools/registry/info-advice.ts` lines 488-498; `tests/midfixes-contract-advice.test.ts` lines 88-100 | Pass |
| 13.8 | Stale and duplicate paths fail safely: expired signals are refused at both `get_advice` and `sell_spot`, and duplicate same-day requests return the input state. | source-verified | `src/farmbench/engine/market-advice.ts` lines 484-508; `src/farmbench/tools/registry/markets-tool-sell-spot.ts` lines 162-172; `tests/unit/entity-readiness/contractors-market-analyst.test.ts` lines 227-236 | Pass |
| 13.9 | `get_advice` is phase `*` in the registry, but it is non-read-only, so the dispatcher's night gate rejects a Night call with `PHASE_NOT_ALLOWED`; the sale rail enforces evening. Both are specific and recoverable. | source-verified | `src/farmbench/tools/registry/info-advice.ts` lines 239-242; `src/farmbench/tools/registry/markets-tool-sell-spot.ts` line 131; `lat.md/simulation.md` phase-clock section | Pass |
| 13.10 | The owner-hours counter is validated non-negative but has no upper bound or annual reset, so it persists across the year boundary forever. | source-verified | `src/farmbench/engine/state/invariants-extra.ts` lines 1549-1560; `src/farmbench/engine/market-advice.ts` lines 165-169 | Fail (MA-102) |
| 13.11 | A fixed-seed 365-day run using the analyst was **not** executed; terminal state, harness faults and money minting are not re-probed. Source shows no mint: the fee is an expense and the multiplier is bounded. | runtime-probed: none | operator constraint; `src/farmbench/engine/market-advice.ts` lines 533-555 | Not re-probed |

## Full trace

1. **Public surface.** `get_advice` and the three consuming rails.
2. **Registration/availability.** As stage 1.
3. **Handler.** Returns a complete replacement state; the dispatcher validates it.
4. **Engine mutation.** Bounded info state, cash, hours.
5. **Scheduler/Night caller.** `advanceAdviceNight` runs inside the Night finance composer under `runTick`.
6. **Persisted state and invariants.** The hub runs after every tick and every non-read-only call.
7. **Observation/alert.** Expiry and stale-signal alerts.
8. **Ledger/NAV settlement.** Balanced posting; cash mark.
9. **Repeat across the year boundary.** `addInfoDays`/`compareInfoDates` handle the wrap; the hours seam does not reset.

## Findings in this stage

- **MA-101 (High)** - duplicate pending id rejected by the hub.
- **MA-102 (High)** - unbounded owner-hours seam.
- **MA-103 (High)** - bounded stores can drop/desync.
- **MA-116 (Low)** - advice sub-state (`deliveredSignals`, `weatherSignalRequests`, `readExpiresAt`) is not fully validated.

## Gate summary

| Gate | Verdict |
|---|---|
| Exposed | Pass |
| Reachable | Pass |
| Executed | Pass |
| Effective | Partial |
| Observable and recoverable | Partial |
| Settled and durable | Partial |
| Repeatable and economical | Not established |

## Stage verdict

Partially functional. Covered states pass the hub and the date algebra is
year-boundary correct, but the multi-crop id collision, the unbounded hours seam
and the lossy bounded stores are durability defects, and no 365-day run was
executed to prove terminal behavior.

Runtime status: **not re-probed** - no dispatcher probe, test run or live provider was authorized.
