# Stage 12 - Profit, invariants and repeatability

**Claim under test:** a fixed-seed 365-day season reconciles quote, booking, penalty or honour, locked cost, seed, stand outcome and NAV; a second season proves pool reseeding, standing and quote history persist; guards fail safely; technical support and economic viability are separate.

## Verdict: Not verifiable (source-only)

No run was executed. The loop's identities are source-verified, but whether 3,200-8,000c/acre plus seed beats an owned planter depends on the season, and `PL-01` distorts capacity comparisons.

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Locked cost identity | `hire-contractor.ts:605` | source-verified | Pass |
| One expense | `coop-system.ts:1239-1251` | source-verified | Pass |
| Stand established by the enabling action | `registry-work-order-planting.ts:191-283` | source-verified | Pass |
| NAV identities | `src/farmbench/engine/scoring.ts:806-880,1320-1377` | source-verified | Pass |
| Pool re-seeds | `contractor-capacity.ts:121-175` | source-verified | Pass structurally |
| Standing persists | `reputation.ts:208-261` | source-verified | Pass structurally |
| Guards | stage 7 | source-verified | Pass except `PL-03` |
| 365-day run | - | not re-probed | Not established |

## Trace

- **Public tool/action.** `hire_contractor`, `plant_field`, `cancel_contractor_booking`.
- **Registration and availability.** Stage 1.
- **Handler.** Booking and enabling plant.
- **Engine mutation.** Stand, seed, ledger, reputation.
- **Scheduler/Night caller.** Settlement.
- **Persisted state and invariants.** Stage 9.
- **Observation and alerts.** Stage 11.
- **Ledger/NAV.** Stage 9.
- **Evidence class.** Source-verified identities; runtime not re-probed. A future probe should use seed 42, realism_v1, standard opening, 365 days, and compare a booked plant hire against an owned planter on the same field/day.

## Findings

- Economic result open.
