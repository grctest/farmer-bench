# Stage 4 — Scheduling, capacity and standing duties

**Stage verdict: Partially functional.** `setStandingDuty` writes a persisted roster and Night materialisation is real, but capacity is derived only from headcount and there is no worker-side `night_work` budget or recovery attribute.

## Evidence matrix

| Claim | Source symbol (`file:line`) | Evidence class |
|---|---|---|
| `setStandingDuty` writes a bounded persisted daily roster from the 11-care-task set | `workforce.ts:78-116,183-243`; `care.ts:18-34` | source-verified |
| Duty `phase` is always `'morning'`, regardless of task | `workforce.ts:224` | source-verified |
| `advanceStandingDuties` runs at Night via `advanceDelegationNight` | `workforce.ts:302-418`; `delegation.ts:237-241`; `labor-system.ts:582-614,676-679,1070` | source-verified |
| `capacityResourcesForState` derives `crew = 1 + employed`; no duty-hour or night-work budget | `scheduler/capacity.ts:80-110` | source-verified |
| `updateWorkerDay` accrues fatigue at `max(0, hours-8)*5`, capped 100 | `labor.ts:81-102` | source-verified |
| `night_check`/`lambing_watch` add morale cost only; no `nightWork` field on `WorkerState` | `task-assignments.ts:41-54,827-830`; `labor.ts:19-56` | source-verified |
| Recovery paths exist (timeOffDays -12 fatigue, injury countdown, morale +5) | `labor-system.ts:713-733` | source-verified |
| No `night_work` attribute in observation | `observe.ts:733-752`; `observe-views.ts:1917-1937` | source-verified |

## Full trace

1. **Public tool/action + exact schema.** `manage_workforce action=roster` with `task`, `assignees[]`, `intervalDays` (1–30), optional `herdId`; `run_round` with `dutyId`/`workerId`; `gaps` read (`tools/registry/workforce.ts:50-114`). Closed schema keys present in `input-schema-fallbacks.json` (`manage_workforce`).
2. **Registration / availability predicate.** Single `workforceToolEntries` entry at `tools/registry.ts:173`; no state predicate; phase `M/A/E`.
3. **Handler.** `setStandingDuty` validates `isCareTask`, non-empty assignees who exist in `labour.workers`, herd existence, interval bounds, dedupes by `task+herdId` with stable ID `DUTY-<task>-<herd|farm>` (`workforce.ts:192-242`).
4. **Engine mutation.** Roster seam persisted; `advanceStandingDuties` rotates assignees by completion count, rolls attendance, stamps care, applies no_show/late economic and morale effects (`workforce.ts:302-418`); `rollWorkerReliabilityNight` folds completions into the reliability seam (`task-assignments.ts:437-473`).
5. **Scheduler / Night caller.** `advanceDelegationNight` calls `advanceStandingDuties` first (`delegation.ts:241`); Night `createLaborSystem` calls `advanceDelegationNight` before payroll (`labor-system.ts:676-679`) and again via `runNightDomainPasses` when no delegation pass ran (`labor-system.ts:591`). Work-order scheduler (`scheduler/index.ts`) never reads the roster; `capacityResourcesForState` counts heads only.
6. **Persisted state + invariants.** `extendedSystems.standingDuties` bounded/validated (`invariants-extra.ts:1102-1138`); completion IDs validated only for caps, not uniqueness (`invariants-extra.ts:1105-1129`).
7. **Observation / alert.** `manage_workforce action=gaps` lists duties, last-done day and overdue IDs (`workforce.ts:97-113`); `standingDutyAlerts` feeds alerts (`observe-views.ts:2145`); no fatigue/night-work alert specific to the hand.
8. **Ledger / NAV settlement.** Care cost per performed duty posts to its expense account/cash (`workforce.ts:258-268`); no_show/late deduct `payAccruedCents` (`workforce.ts:337-383`). Wages otherwise accrue from default hours (LW-04).
9. **Gate result.** Exposed ✓, Reachable ✓, Executed ✓, Effective **partial** (LW-09, LW-03), Observable **partial** (LW-08), Settled ✓, Repeatable ✓.

## Findings attached to this stage

- **LW-03 (High)** — no worker night-work exposure; owner seam receives it instead.
- **LW-04 (High)** — duty attendance does not drive wage accrual.
- **LW-09 (Medium)** — capacity does not budget duty hours.

Fix and regressions: `findings-and-fixes.md`.
