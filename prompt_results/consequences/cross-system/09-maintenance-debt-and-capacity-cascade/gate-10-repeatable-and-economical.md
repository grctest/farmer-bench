# Gate 10 - Repeatable and economical

**Gate goal:** a second season reaches a terminal state without harness faults; support-cost evidence is separate from economic viability.

## Trace tuple

| Field | Value |
|---|---|
| Public tool/action and schema | Any in-scope tool across two years; `end_phase`/`advance_one_day` roll the clock |
| Registration / availability predicate | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Handler | See gate 01 |
| Engine mutation | `src/farmbench/engine/clock.ts#advancePhase` (`:99-131`) rolls `yearIndex`; no machinery/shop/upkeep/lien reset |
| Scheduler / Night caller | `src/farmbench/engine/systems.ts#createStandardSystems` (`:152-219`) runs the same system set in every year |
| Persisted state | All year-scoped stamps are compared against `state.clock.yearIndex` (`layUpYearIndex`, `lastColdExposureYearIndex`, `calibrationDays`, lease expiry, accrual markers) |
| Observation / alert | Year-aware reads use `dayOrdinal`/`absoluteRunDay`; `pausedDays`, `overdueDays`, `resumeWindowOpen` all cross the boundary |
| Recovery action | Same tools in year 2; `draw_machine_from_layup` clears stale lay-up, `complete_upkeep` clears debt |
| Buyer / disposal gate | Auction/lease expiry use `dayOrdinal` so they survive the boundary (`machinery.ts:688-718`, `machinery-system.ts:1618-1656`) |
| Ledger / NAV settlement | Ledger persists; `computeNav` reads the same persisted buckets in year 2; `bankruptcyReason` is the terminal gate (`scoring.ts:1788-1806`) |
| Exact source symbol | `src/farmbench/engine/clock.ts#advancePhase`; `src/farmbench/engine/scoring.ts#bankruptcyReason` |
| Evidence class | source-verified |

## Technical repeatability (source-derived)

- No machinery, shop, upkeep or lender path keys on a literal `yearIndex === 0`; the year-aware helpers take any non-negative index (`dayOrdinal` at `machinery.ts:688-696` throws only for a negative/non-integer year or a day outside 1..365).
- Bounded collections stay bounded: shop jobs 12 with oldest completed rows dropped (`shop.ts:34-38`, `:107-119`), parts lines 12, upkeep items 64 (`upkeep.ts:49`), machine auctions bounded by `FOUNDATION_BOUNDS.maxMachineAuctions`.
- Year-scoped `programsState.funds` keys add a small constant number per year; nothing is keyed by tick in a way that grows per phase.
- A 730-day horizon is within the clock's safe-integer range; `addInfoDays` and `nextMorning` handle the 365 -> 1 rollover.
- No harness fault (unbalanced posting, invariant TypeError) was found by inspection in the repeat path. This is a source-derived expectation, not a runtime result.

## Support cost versus economic viability

Support-cost evidence (source-derived, integer cents, opening fleet):

| Recurring support cost | Authority | Scale |
|---|---|---|
| Nightly upkeep reserve: 5%/365 of machine+structure resale | `obligations-night.ts:652-685` | With the opening fleet and structures the reserve is roughly 3,000-3,500c/Night, about 1.1-1.3M cents per year |
| Flat deferred-upkeep accrual | `finance-upkeep.ts:90-105` | Capped at 5,300c per debt point per year |
| Time-weighted deferred-upkeep top-up | `upkeep.ts:375-433` | Uncapped; about 132,600c per debt point per year at constant load (source-derived), and unbounded across a 730-day run in segments |
| Winter lay-up | `machinery-system.ts:2495-2512` | 8,500c per machine per lay-up, up to shed capacity (15 slots at 3,000 sq ft / 200 sq ft) |
| Scheduled service | `machinery.ts:253-262` | Dealer quote or NAV uplift, whichever is larger; can be a large share of full-condition value at low condition |

Economic viability is **not** established: with deferred upkeep the debt leg can exceed the entire farm's margin and drive cash negative within a season; bankruptcy (`insolvent` after three negative-NAV days, or `persistent_negative_cash`) is a normal terminal state and is rankable. Technical support (the run reaches a terminal state without a harness fault) and economic viability (the farm stays solvent and profitable) therefore give different verdicts, as the prompt requires.

## Second-season state hazards (source-derived)

- A machine laid up in year N stays `laidUp: true` for year N+1 while `layUpProtectionActive` protects it; the shed slot stays occupied until `draw_machine_from_layup` is called (`machinery-system.ts:2389-2399`, `:2427-2439`).
- `coldExposureCount` re-bases per year, so the six-night cap applies per year rather than per machine lifetime (`machinery-system.ts:2639-2643`).
- Deferred-upkeep time weighting restarts at day 1 of year 2 because only day-of-year is stored (`upkeep.ts:354-369`).

## Verdict

**PASS technically, ECONOMICALLY UNPROVEN.** The second season runs on the same persisted state with no source-visible harness fault and no reset. Support costs are real and separable; economic viability is only a source-derived expectation and is at risk from the uncapped upkeep top-up.
