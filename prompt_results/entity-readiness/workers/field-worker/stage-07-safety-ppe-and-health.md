# Stage 7 — Safety, PPE and health

**Stage verdict: Partially functional.** Injury rolls and PPE/filing/heat factors are live, and `workerAvailable` excludes injured workers; night −12 recovery is nevertheless conditional on the same day's work, so an injured/overtime field hand may not recover as advertised.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | `buy_ppe`, `schedule_safety_inspection` exposed (source-verified) |
| Reachable | PASS | Employed worker, stocked PPE (source-verified) |
| Executed | PASS | `rollInjury` runs at Night for worked hands (source-verified) |
| Effective | PARTIAL | PPE/fatigue/heat change rate; recovery conditional (source-verified) |
| Observable | PASS | `WORKER_INJURY`/`WORKER_COMP_CLAIM` notices (source-verified) |
| Settled | PASS | Comp claim posts insurance/cash once (source-verified) |
| Repeatable | PASS | Injury days decrement nightly (source-verified) |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `rollInjury` private, uses fatigue/cert/PPE/heat | `src/farmbench/engine/labor-system.ts:184-241` | source-verified |
| `workerAvailable` excludes injury | `src/farmbench/engine/labor.ts:270-277` | source-verified |
| `PPE_PROFILES` / `LABOUR_FILING_IDS` real | `src/farmbench/engine/labour-compliance.ts:132,20` | source-verified |
| `heatInjuryFactor` real | `src/farmbench/engine/safety-system.ts:73` | source-verified |
| Night injury recovery decremented only when `isNight` | `src/farmbench/engine/labor-system.ts:845-852` | source-verified |

## Full trace

- **Public tool + schema.** `get_worker_exposure`, `buy_ppe`, `schedule_safety_inspection`. _[source-verified]_
- **Handler.** `rollInjury` draws ergonomic then safety incidents; serious if uncertified and fatigue>60. _[source-verified]_
- **Engine mutation.** `WorkerState.injury` with `daysRemaining`; comp claim posted. _[source-verified]_
- **Scheduler / Night.** Injury roll and recovery are Night-only; `runNightDomainPasses` advances compliance. _[source-verified]_
- **Observation.** `get_worker_exposure` reports worker injury and exposure. _[source-verified]_
- **Ledger / NAV.** Comp claim debits insurance/credits cash once. _[source-verified]_
- **Exact symbols.** `rollInjury`, `workerAvailable`, `PPE_PROFILES`, `LABOUR_FILING_IDS`, `heatInjuryFactor`, `ppeHazardFactor`. _[source-verified]_
- **Evidence class.** Source-verified; No runtime probe was performed (no operator authorization); dispatcher success is **not runtime-probed**. _[source-verified]_

## Consequence

Safety mechanics are consequential; queued field work stays recoverable because binding is non-destructive. The recovery caveat is recorded as FW-04.
