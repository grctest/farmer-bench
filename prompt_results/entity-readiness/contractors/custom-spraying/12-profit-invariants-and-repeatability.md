# Stage 12 - Profit, invariants and repeatability

**Claim under test:** a fixed-seed 365-day season reconciles quote, booking, penalty or honour, locked cost, actual spray outcome and NAV; a second season proves pool reseeding, standing and quote history persist; guard paths fail safely; technical support and economic viability are reported separately.

## Verdict: Not verifiable (source-only)

No run was executed. Accounting identities are source-verified, but `SP-01` and `SP-02` would distort any seeded comparison, and neither the 900c reference rate nor one seed establishes profitability.

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Locked cost = rate x acres | `hire-contractor.ts:605,764` | source-verified | Pass |
| One expense per job | `coop-system.ts:1239-1251`; `hire-contractor.ts:1088-1100` | source-verified | Pass |
| Real spray outcome on booked path | `coop-system.ts:771-782,1189-1201` | source-verified | Pass if the agent completes the order |
| NAV identities | `src/farmbench/engine/scoring.ts:806-880,1320-1377` | source-verified | Pass |
| Pool re-seeds per year | `contractor-capacity.ts:121-175` | source-verified | Pass structurally |
| Standing persists | `reputation.ts:208-261` | source-verified | Pass structurally |
| Guard paths | stage 7 | source-verified | Pass except `SP-03`/`SP-05` |
| 365-day terminal run | - | not re-probed | Not established |

## Trace

- **Public tool/action.** `hire_contractor`, `spray_field`, `cancel_contractor_booking`, `advance_one_day`.
- **Registration and availability.** Stage 1.
- **Handler.** Both hire branches and the enabling spray.
- **Engine mutation.** Spray settlement, ledger, reputation.
- **Scheduler/Night caller.** `settleDueContractorBookings`.
- **Persisted state and invariants.** Stage 9.
- **Observation and alerts.** Stage 11.
- **Ledger/NAV.** Stage 9.
- **Evidence class.** Source-verified identities; runtime not re-probed. A future authorised probe should use seed 42, realism_v1, standard opening, 365 days, and compare booked spray versus direct `spray_field` for the same field, product and day.

## Findings

- Economic result open.
