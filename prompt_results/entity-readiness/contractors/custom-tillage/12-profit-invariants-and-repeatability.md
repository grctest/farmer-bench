# Stage 12 - Profit, invariants and repeatability

**Claim under test:** a fixed-seed 365-day season reconciles quote, booking, penalty or honour, locked cost, field-state outcome and NAV; a second season proves pool reseeding, standing and quote history persist and the tillage effect endures; guards fail safely; technical support and economic viability are separate.

## Verdict: Not verifiable (source-only)

No run was executed. The effect and accounting identities are source-verified, but the value of a till pass depends on the following crop and weather, which only a seeded run can measure.

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Locked cost identity | `hire-contractor.ts:605,764` | source-verified | Pass |
| One expense | `coop-system.ts:1239-1251`; `hire-contractor.ts:1088-1100` | source-verified | Pass |
| Real field effect | `crop-operations.ts:1822-1930`; `coop-system.ts:869-880` | source-verified | Pass |
| NAV identities | `src/farmbench/engine/scoring.ts:806-880,1320-1377` | source-verified | Pass |
| Pool re-seeds | `contractor-capacity.ts:121-175` | source-verified | Pass structurally |
| Standing persists | `reputation.ts:208-261` | source-verified | Pass structurally |
| Guards | stage 7 | source-verified | Pass except `TL-04` |
| 365-day run | - | not re-probed | Not established |

## Trace

- **Public tool/action.** `hire_contractor`, `start_work_order`, `cancel_contractor_booking`.
- **Registration and availability.** Stage 1.
- **Handler.** Both hire branches.
- **Engine mutation.** Field state, ledger, reputation.
- **Scheduler/Night caller.** Settlement.
- **Persisted state and invariants.** Stage 9.
- **Observation and alerts.** Stage 11.
- **Ledger/NAV.** Stage 9.
- **Evidence class.** Source-verified identities; runtime not re-probed. A future probe should use seed 42, realism_v1, standard opening, 365 days, and compare hired till versus an owned tractor pass on the same field/day.

## Findings

- Economic result open.
