# Gate 10 - Repeatable and economical

Verdict: **NOT VERIFIED.** No second season or second beef herd was executed (runtime not probed).
Source review finds no harness fault in the beef path and bounded state, but repeatability and
cost-per-outcome can only be asserted from a committed run artifact, which this audit does not have.

## Trace tuple - `beef_cow_calf`

| Element | Evidence |
|---|---|
| Public tool/action and schema | Full set from gates 1-9 [source-verified] |
| Registration/availability predicate | Livestock domain; caps per species [source-verified] |
| Handler | `manageLivestock`, `buyLivestock`, care/health/predation/housing handlers [source-verified] |
| Engine mutation | `advanceHerdForTick`, `updateLivestock`, `settleMortality`, `advanceHerdGestation`, `advanceHerdDisease`, `advanceDisposalCompounding` [source-verified] |
| Scheduler/Night caller | `createStandardSystems` -> canonical order; `createFinanceSystem` Night [source-verified] |
| Persisted state | Bounded: care 20 tasks, procedures 20, movements 256, genetics 400, vaccinations 5, health episodes 64, disposal keys 512, BCS history 14, individuals capped at 2,500 [source-verified] |
| Observation/alert | Same readouts as gate 6 [source-verified] |
| Recovery action | Same as gate 7 [source-verified] |
| Buyer/disposal gate | Same as gate 8 [source-verified] |
| Ledger/NAV settlement | Same as gate 9 [source-verified] |
| Evidence class | Source-verified for structure; **runtime-probed: none** |

## Source-derived repeatability checks

| Check | Result |
|---|---|
| Deterministic draws | All stochastic livestock draws are addressed on named streams (`livestock`, `herd.individual`, `health.treatment`, `breeding.conception`, `husbandry.routine`, `disposal.avian`, `predation`) via `uniform`/`headDraw`; inputs are sorted by id before per-head draws [source-verified] |
| State growth bounded across years | Yes - every retained collection has a published cap; feed/water/stock are quantities, not unbounded lists [source-verified] |
| Year rollover | `clock.ts#advancePhase` rolls day 365 to year+1 day 1 with ticks monotonic; no livestock reset [source-verified] |
| Second calving cycle | A bred beef herd advances `breeding.daysBred` nightly to 283 and calves; a second cycle requires re-breeding, gated on condition/health (and see FB-01: a bought herd is BCS 1 for months) [source-verified] |
| Harness faults reachable from caller input | Caller errors are classified as `VALIDATION_ERROR` by `tool-codes.ts#classifyToolError`; engine `RangeError`s are thrown only on state invariants that the boundary already checks [source-verified] |
| Guard paths fail safely | Purchase above cap returns `HOUSING_CAP_EXCEEDED`; below minimum `BATCH_BELOW_MINIMUM`; unknown herd `UNKNOWN_HERD`; sale gate returns a code without removing cash or head; insufficient cash returns `INSUFFICIENT_FUNDS` [source-verified] |
| Support cost separate from economic viability | The benchmark's provider/token cost is outside the farm economy; the farm economic verdict (gate 8/9, README) is separate from the harness support cost [source-verified] |

## Why the verdict is NOT VERIFIED

- The prompt requires seeds 1/2/3 and a 730-day carry-over run; none was executed and no committed
  beef run artifact exists in this repository slice that this audit may cite.
- The prior folder's reports are historical only and cannot prove current repeatability.
- Source shows no obvious non-termination: head is a non-negative integer that only falls through
  settlement, and every per-tick collection is capped. But "no harness fault in a real run" is an
  empirical claim that source reading cannot settle.
