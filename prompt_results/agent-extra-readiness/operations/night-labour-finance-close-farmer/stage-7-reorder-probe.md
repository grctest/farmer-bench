# Stage 7 - Reorder probe

Swap the pass order; does payroll or scoring change incorrectly?

## Evidence matrix

| Dimension | Result |
|---|---|
| Tool/schema | No tool; composition-level property. |
| Registration/availability | `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts:487-525`); `createFinanceSystem` (`src/farmbench/engine/finance-system.ts:142-208`); system array (`src/farmbench/engine/systems.ts:163-231`). |
| Handler | Sequential calls with shared mutable state. |
| Engine mutation | Any reorder changes which pass sees which state. |
| Scheduler/Night caller | Tick pipeline order. |
| Persisted state/invariants | Ledger is balanced, but balances differ by order. |
| Observation/alert | Run hash / golden comparison is the detector. |
| Ledger/NAV | Posting order is hash order (`lat.md/finance-night.md:1-7`). |
| Source symbol | `src/farmbench/engine/systems.ts#createStandardSystems`; `src/farmbench/engine/finance-system.ts#createFinanceSystem`. |
| Evidence class | source-verified. |

## Trace

A reorder does change payroll and scoring: e.g. moving finance before labour would make `payrollPenaltyNight` read yesterday's `wagesPayableCents`, and moving performance before delegation would score pre-review task state. The code has no runtime assertion of the required order - it is only the array literal plus the canonical hash/golden tests. So the change is not silent to a deterministic replay check, but it is silent to the engine itself and to an agent reading state (finding F16-4).

This stage is partially functional.
