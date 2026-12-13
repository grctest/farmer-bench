# Stage 12 - Profit, invariants and repeatability

**Claim under test:** a fixed-seed 365-day harvest reconciles quote, booking, penalty or honour, locked cost, grain delivered and NAV; a second season proves pool reseeding, standing and quote history are durable; guard paths fail safely; and technical support is reported separately from economic viability.

## Verdict: Not verifiable (source-only)

No run was executed. The source supports the accounting identities, but technical support is already reduced by `CH-01` (booked harvest quality parity) and `CH-02` (no immediate drawdown), and neither the 3,500c reference rate nor any seed can establish this service's profitability without a run.

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Locked cost = rate x acres | `src/farmbench/tools/registry/machinery/hire-contractor.ts:605,764` | source-verified | Pass |
| One expense per job | `src/farmbench/engine/coop-system.ts:1239-1251`; `hire-contractor.ts:1088-1100` | source-verified | Pass |
| Grain delivered on booked path | `src/farmbench/engine/coop-system.ts:831-849` | source-verified | Pass, but lot quality is degraded (`CH-01`) |
| NAV counts grain and cash | `src/farmbench/engine/scoring.ts:806-880,1320-1377` | source-verified | Pass |
| Pool re-seeds each year | `src/farmbench/engine/contractor-capacity.ts:121-142,150-175` (`yearIndex` in RNG coordinate and offset) | source-verified | Pass structurally - deterministic per (seed, year, week, service) |
| Standing persists | `src/farmbench/engine/reputation.ts:208-261` | source-verified | Pass structurally |
| Guard paths fail safely | see stage 7 matrix | source-verified | Pass (with `CH-08`) |
| Immediate capacity starvation | `src/farmbench/tools/registry/machinery/hire-contractor.ts:701-712` | source-verified | Fail (`CH-02`) |
| 365-day terminal run without harness faults | - | not re-probed | Not established |

## Trace

- **Public tool/action.** The whole loop: `hire_contractor`, `get_contractor_market`, `cancel_contractor_booking`, `advance_one_day`/`end_day`, sale tools for the grain.
- **Registration and availability.** As stage 1.
- **Handler.** Immediate and booked paths.
- **Engine mutation.** Harvest, ledger, reputation, booking lifecycle.
- **Scheduler/Night caller.** `settleDueContractorBookings`.
- **Persisted state and invariants.** `assertScheduledItems`, balanced ledger, field/inventory invariants.
- **Observation and alerts.** Stage 11.
- **Ledger/NAV.** Stage 9.
- **Evidence class.** Source-verified for the identities; runtime not re-probed. A future authorised probe should use the recorded setup (seed 42, realism_v1, standard opening, 365 days) and compare owned-combine, immediate-hire and booked-hire harvests of the same mature field on the same day.

## Findings

- The economic question is open. The two High findings are preconditions for a meaningful seeded run.
