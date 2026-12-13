# Stage 12 - Profit, invariants and repeatability

**Claim under test:** a fixed-seed 365-day season reconciles quote, booking, penalty or honour, locked cost, actual feed quality and NAV; a second season proves pool reseeding, standing and quote history persist; guards fail safely; technical support and economic viability are separate.

## Verdict: Not verifiable (source-only)

No run was executed. The recorded-only contract is source-verified, but paying 1,400-3,500c/acre for crew-days that produce no feed is economically questionable and must be measured, not asserted.

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Locked cost identity | `hire-contractor.ts:605,764` | source-verified | Pass |
| One expense | `coop-system.ts:1239-1251`; `hire-contractor.ts:1088-1100` | source-verified | Pass |
| No feed from hire | `coop-system.ts:812-830`; `hire-contractor.ts:849-1087` | source-verified | Pass |
| NAV identities | `src/farmbench/engine/scoring.ts:806-880,1320-1377` | source-verified | Pass |
| Pool re-seeds | `contractor-capacity.ts:121-175` | source-verified | Pass structurally |
| Standing persists | `reputation.ts:208-261` | source-verified | Pass structurally |
| Guards | stage 7 | source-verified | Pass except `BA-03` |
| 365-day run | - | not re-probed | Not established |

## Trace

- **Public tool/action.** `hire_contractor`, `manage_forage`, `cancel_contractor_booking`.
- **Registration and availability.** Stage 1.
- **Handler.** Hire and forage.
- **Engine mutation.** Ledger only for the hire.
- **Scheduler/Night caller.** Settlement and forage pass.
- **Persisted state and invariants.** Stage 9.
- **Observation and alerts.** Stage 11.
- **Ledger/NAV.** Stage 9.
- **Evidence class.** Source-verified identities; runtime not re-probed. A future probe should use seed 42, realism_v1, standard opening, 365 days, and compare hiring a bale crew against owning a baler for the same windrow.

## Findings

- Economic result open.
