# Stage 12: Profit, invariants and repeatability

Verdict: **Not verifiable** (source-only audit). Technical support is
source-verified; economic viability is not established.

Declared replay identity (not executed): seed `farmer-bench-audit-planter-16row`,
ruleset `standard`, opening scenario `default` 40-acre lease, horizon 365 days.

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Purchase/lease/options/maintenance/repair/lay-up all post to the ledger | `machinery.ts:1267-1285` (buy); lease handler; `machinery-configure.ts:573-590` (options); `machinery-system.ts:2746-2800` (service); `machinery-repair.ts:416` (repair); `machinery-system.ts:2530-2545` (lay-up) | One balanced posting per event | source-verified |
| Ending NAV reconciles | `scoreFarmRun` `src/farmbench/engine/scoring.ts:1320`; machinery sum `814-817`; inventory and cash components | NAV is derived from persisted resale/inventory/cash, not from work-order labels | source-verified |
| Invariants hold | `assertStateInvariants` `src/farmbench/engine/state/invariants.ts`; run on post-invoke state `src/farmbench/runner/dispatcher.ts` | Structural checks only; no runtime sweep executed here | source-verified |
| Ledger stays balanced | `postLedgerEntry` `src/farmbench/engine/ledger.ts` | Debit/credit pairs at every machinery call site | source-verified |
| Tick boundary persistence | `runTick` `src/farmbench/engine/tick.ts`; calibration and condition stamps persist on `MachineState` | Fields are state, not ephemeral locals | source-verified |
| Repeatability over two years | calibration date and condition persist; `layUpThroughYearIndex` spans one year | Source supports persistence; a second-year run was not executed | source-verifiable, not proven |
| 9 ac/h advantage vs breakdown exposure | `areaRateAcH` 9 vs `planter_8row` 5; `readyTickAfterDays` 2–5 days downtime | 180 acres of exposure per 2 repair days at 10 h/day; advantage 1.8× the 8-row rate | source-derived arithmetic |
| Entity profitability | none | Not provable from one seed or a reference margin; no run executed | not established |

## Technical vs economic

- Technical: the planter is supported end to end in source (acquisition,
  binding, planting, stand, wear, service, repair, lay-up, resale) with the
  documented gaps in stages 4, 5, 6, 8 and 9.
- Economic: the higher capacity covers more acres in the good window, but the
  same wide pass raises compaction per acre and a late breakdown strands more
  acres. Whether this is profitable needs a fixed-seed 365-day run with the
  declared identity above; it was not run in this batch.

## Guards

- `assertStateInvariants`, `postLedgerEntry` and `runTick` are the guard path
  named by the prompt; their source contracts are intact. Driving them was not
  permitted here (source-only, no full check chain).
