# Stage 5 — Nightly progression (`advanceIncidentsNight`)

Unmitigated incidents must worsen and damage assets.

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Night caller | `advanceIncidentsNight` in the labor Night pass | `src/farmbench/engine/labor-system.ts:498` |
| Loss trigger | Open/escalated past deadline, one per deadline window | `src/farmbench/engine/emergency-response.ts:579-604` |
| Loss amount | `lossPerDay * (1 - containment*0.75) * compoundFactor` | `:606-609`
| Compound factor | 1..2 from active event | `:565-576`; `events.ts:1426`
| Escalation | status `escalated` after a loss | `:627-638`
| Loss cap | `MAX_UNMITIGATED_LOSSES = 4` | `:162,596`
| Dedup | `lossDeadlineKeys` | `:597-604,634-637`
| Ledger | Balanced losses/cash post | `:610-626`
| Evidence class | source-verified | |

## Per-stage trace

- **Tool/schema:** no direct tool; status readout reports escalated incidents.
- **Registration/availability:** runs in every standard Night via the labor system.
- **Handler:** maps incidents and posts losses.
- **Engine mutation:** incident loss counters and ledger.
- **Scheduler/Night caller:** `labor-system.ts:498`.
- **Persisted state/invariants:** bounded history keys (`.slice(-4)`).
- **Observation/alert:** `incidentAlerts` includes escalated incidents.
- **Ledger/NAV:** losses reduce cash and NAV.
- **Source symbol file:line:** `src/farmbench/engine/emergency-response.ts:557-650`.
- **Evidence class:** source-verified.

## Verdict

**Functional, but capped.** Losses recur and escalate, but an incident stops charging after four postings and is reduced up to 75% by partial containment. A neglected flood therefore has a bounded cost (F7).
