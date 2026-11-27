# Stage 5 — Fatigue, recovery and overtime

Verdict: **Not functional** for the crew. Fatigue gain and Night recovery are live generically, but no flower cut charges fatigue, so four bloom-window cuts cannot accumulate durable fatigue.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No flower fatigue action |
| Reachable | Fail | No cut hours to fatigue |
| Executed | Fail | `fatigueGainForHours:104` has no flower caller |
| Effective | Fail | No cut-quality or safety consequence |
| Observable and recoverable | Fail | No fatigue trend for cutters |
| Settled and durable | Fail | No overtime cost for a cut |
| Repeatable and economical | Fail | No four-cut accumulation |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Fatigue gain is live | `src/farmbench/engine/labor.ts#fatigueGainForHours:104` | Published curve for booked hours | source-verified |
| Night recovery is live | `src/farmbench/engine/labor.ts#NIGHT_FATIGUE_RECOVERY_POINTS` | Overnight recovery for known hours | source-verified |
| Daily cycle suppresses recovery on overtime | `src/farmbench/engine/labor-system.ts#dailyLaborCycle:134` | Overtime premium charged once | source-verified |
| Safety incident rate is live | `src/farmbench/engine/safety-system.ts#safetyIncidentRate:7` | No flower cut input | source-verified |
| Design intent requires accumulation | `lat.md/community-welfare.md:65`, `lat.md/machinery-labor.md:23` | Whole-day fatigue documented generically | committed-artifact |

## Full trace

1. **Public tool/action + schema.** No flower fatigue action.
2. **Registration / availability.** Generic registry only.
3. **Handler.** No flower handler charges fatigue.
4. **Engine mutation.** `fatigueGainForHours:104` runs for known work; no cut.
5. **Scheduler / Night caller.** `runNightDomainPasses:678` recovers generically.
6. **Persisted state + invariants.** No cut-specific fatigue stamp.
7. **Observation / alert.** No cut fatigue readout.
8. **Ledger / NAV settlement.** `settleWorkerPay:169` charges no cut overtime.
9. **Exact symbols / evidence class.** Source rows **source-verified**, doc rows **committed-artifact**.

## Findings

FCREW-09 (Medium). Fix: route per-cut hours through `fatigueGainForHours:104` and `dailyLaborCycle:134`, verify four-window accumulation and Night recovery, and link fatigue to `safetyIncidentRate:7`. See `findings-and-fixes.md`.
