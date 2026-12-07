# Stage 4 - Finance close

Does `createFinanceSystem` settle only after the labour and delegation passes?

## Evidence matrix

| Dimension | Result |
|---|---|
| Tool/schema | Night finance composer. |
| Registration/availability | `src/farmbench/engine/finance-system.ts:142-208`; registered after the labour system in `createStandardSystems` (`src/farmbench/engine/systems.ts:200-229`). |
| Handler | Runs only in the Night phase; sequences lifecycle/wear, insurance, payroll penalty, tax, obligations, transfers, compliance, lending. |
| Engine mutation | Ledger postings, cash, debt, covenants, failure candidate. |
| Scheduler/Night caller | Tick pipeline; the system array order determines the order. |
| Persisted state/invariants | Balanced ledger; `covenantsNight` evaluates NAV after all auxiliary settlements. |
| Observation/alert | Notices from each subsystem, obligation wall. |
| Ledger/NAV | Yes - the close posts to the ledger and reads NAV. |
| Source symbol | `src/farmbench/engine/finance-system.ts#createFinanceSystem`; `src/farmbench/engine/systems.ts#createStandardSystems`. |
| Evidence class | source-verified. |

## Trace

In the standard system set, labour (and therefore delegation and payroll withholding) runs before finance, so the close observes settled labour state. `payrollPenaltyNight` reads `wagesPayableCents`/`payrollOverdueDays` written by labour (`src/farmbench/engine/labor-system.ts:1102-1116`). Nothing inside `createFinanceSystem` asserts that labour already ran; the guarantee is positional (finding F16-4). The composer itself is correctly Night-only and deterministic.

This stage is functional in the shipped composition.
