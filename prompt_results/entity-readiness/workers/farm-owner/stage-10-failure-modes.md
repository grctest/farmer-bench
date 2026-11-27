# Stage 10 — Failure modes: unavailability, retirement, death, and gate rejection

Verdict: **Partially functional**. Injury is a genuine temporary gate with queue/retry and safe failure. Retirement and death are unreachable in a standard run, and the 12-hour cap does not reject.

## Evidence matrix

| Trace element | Current reality (source-verified) | Exact source symbol | Class |
|---|---|---|---|
| Public tool/action + schema | `rest_until_fit` (dispatcher-owned multi-day sleep, rejects `dry_run`), `hire_worker`, `assign_task`, `delegate_work_order`, `activate_work_order`. | `tools/registry/labor.ts:488-513`; `runner/dispatcher.ts:1301-1354` | source-verified |
| Registration / availability | `rest_until_fit` only while `isOwnerUnavailable`; hire/external-labour tools gated by `externalLaborAllowed`. | `tools/registry/labor.ts:495-499`, `:98` | source-verified |
| Handler | Dispatcher `OWNER_CAPABILITY_BLOCKED` with alternatives and `expectedRecoveryDay`; activation `OPERATOR_EXHAUSTED`; scheduler `paused_owner_injury`. | `runner/dispatcher.ts:1037-1071`; `tools/registry-work-order-activation.ts:158-191`; `engine/scheduler/index.ts:523-546` | source-verified |
| Engine mutation | Injury seam persisted; `rest_until_fit` advances sleep through normal phase cascade; worker cover hired at urgency premium when available. | `runner/dispatcher.ts:1324-1353`; `tools/registry/labor.ts:290-300` | source-verified |
| Scheduler/Night caller | Deterministic recovery from `OWNER_RECOVERY_DAYS`/`OWNER_IMMOBILE_DAYS`; `advanceOwnerIllnessNight` first in night passes. | `engine/labor-system.ts:368-386`, `:590`; `engine/wellbeing-system.ts:366-377` | source-verified |
| Persisted state + invariants | `assertOwnerWorkState`; `assertStateInvariants` at validated ticks; `ownerLifecycle` seam validated separately when present. | `engine/state/invariants-extra.ts:556-607`; `engine/state/invariants.ts:89-104` | source-verified |
| Observation / alert | `owner:recovery` alert with enabling tools; owner view publishes `recoveryDaysRemaining`, blocked capabilities, `expectedRecoveryDay`. | `engine/observe-alerts.ts:1027-1035`; `engine/observe.ts:1846-1880` | source-verified |
| Ledger / NAV settlement | No cash mint on blocked owner day; disability sick pay only when enrolled; off-farm income zeroed. | `engine/labor-system.ts:387-425`, `:504-511` | source-verified |

## Terminal-outcome check

`OwnerWorkOutcome.retired`/`.deceased` exist in `engine/labor.ts:203-237`, and `isRunOverByOwnerDeath` gates `engine/facade.ts:312-317`. But `ownerWorkOutcome` has no live caller outside public exports, and `ownerLifecycle` is never created (stage 7). `retireOwner` would additionally require `clock.yearIndex >= 20` (`engine/owner-lifecycle.ts:214-224`), impossible within the 365-day/4-phase horizon where `yearIndex` stays 0. Thus **retired** and **deceased** are not terminal states observable in a standard run; design docs call them non-terminal/illness states (`lat.md/community-welfare.md:25-29`, committed-artifact), conflicting with the prompt's terminal framing — the source is authoritative and neither behaviour is reachable.

## Gate assessment

- **Exposed / Executed / Observable / Settled** — pass for injury/blocked-work/retry.
- **Effective** — fail for retirement/death and 12-hour-cap rejection.
- **Repeatable / economical** — not probed; guard-path failure source-derived only.

Findings: **FO-02**, **FO-03**, **FO-04**.
