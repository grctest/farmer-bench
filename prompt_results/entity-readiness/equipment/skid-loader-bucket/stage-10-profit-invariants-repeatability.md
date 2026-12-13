# Stage 10 - Profit, invariants and repeatability

Verdict: **Not verifiable** for economics and repeatability (source-only audit;
no fixed-seed run was executed). Invariants are structurally present and the
construct uplift is provably favourable by source arithmetic.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
| --- | --- | --- | --- |
| Ledger balance enforced | `src/farmbench/engine/ledger.ts#postLedgerEntry` refuses unbalanced entries; `#assertLedgerBalanced` | source-verified | Pass |
| Invariants on post-invoke state | `src/farmbench/runner/dispatcher.ts` calls `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Pass |
| Unique machine ids and bound machines | `assertStateInvariants` (`assertUnique` over machine ids and bound machines) | source-verified | Pass |
| NAV includes the bucket once | `src/farmbench/engine/scoring.ts#collectRawSums` machinery bucket | source-verified | Pass |
| Second-year persistence | no run; fields (`condition`, `engineHours`, `odometerKm`, `lastServiceEngineHours`, `layUpYearIndex`) are persisted state and survive by construction | source-only | Not verified |
| 365-day terminal state without harness faults | no run | - | Not verified |
| Economics | see arithmetic below | source-derived | Exploitable, not viability |

## Source-derived arithmetic (not a runtime result)

Opening barn: `resaleValueCents = 2,500,000`, `condition = 70`
(`src/farmbench/engine/scenario.ts#STRUCTURES`). `applyStructureConstruction`
derives basis `resale * 100 / condition = 3,571,428c` and each order adds 10
condition points, so three orders reach condition 100 and resale 3,571,428c
(+1,071,428c). Each order can be booked for `acres: 0.1`: at the bucket's 1.8 m
width, 6 kph and 0.8 efficiency the plan is about 2.67 ac/h, so 0.1 acre is
~0.04 machine-hours - fuel under 25c and negligible wear. `sell_structure` then
pays the condition-scaled quote minus 3% commission and 15,000c transport.
This is a large value mint, not evidence that a season with the bucket is
profitable.

## Repeatability

- Second cycle: `duplicateEquipmentAcquisition` allows only one bucket per farm
  (`registry/machinery.ts:606`), so a second cycle must reuse the same asset;
  that is supported but unverified at runtime.
- Guard paths: see stage 9; they fail closed except the unowned-label path.

## Findings

`EQ-C1` is the profitability-relevant finding: the source arithmetic shows the
construct uplift dominates any realistic operating cost. Technical support and
economics are therefore reported separately: the loop is technically mostly
wired, and the economics are exploitable rather than proven.
