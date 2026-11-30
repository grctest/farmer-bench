# Stage 11 — Observation, status and the next enabling tool

Scope: verify observation discloses driver skill, CDL/exemption, hours, fuel, load weight, queue wait and next enabling tool with gate-specific alerts. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| CDL/exempt miles/payload verdict | `observe-views.ts` logistics slices | source-verified | published |
| Queue/fuel | `FUEL_RESERVE_LOW`/`FUEL_RESERVE_INSUFFICIENT` alerts, unified queue readout | source-verified | visible, some indirect |
| Load/hours | logistics readiness view, `get_action_capacity` | source-verified | hours/load disclosed |
| Next enabling tool | `noticeEnablingTool` (`observe-alerts.ts`) | source-verified | certify/reduce load/refuel/reassign/wait queue |
| Gate-specific alerts | compliance verdict failures surfaced through observation | source-verified | exact gate named |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `get_observation`, logistics status tools, `get_action_capacity` |
| Registration / availability | read-only tools in their phases |
| Handler | handlers project persisted state |
| Engine mutation | none |
| Scheduler/Night caller | `runTick` refresh |
| Persisted state / invariants | no mutation |
| Observation / alert | blocked haul has visible reason and enabling tool |
| Ledger/NAV settlement | n/a for read-only tools |
| Evidence class | source-verified (no runtime probe) |

## Findings

None open (some readouts indirect rather than pre-commit numbers). See `findings-and-fixes.md`.

## Regression scenarios

- Positive: observation shows a driver missing CDL beyond 150 miles and names `manage_workforce certify`.
- Negative: qualified driver with fuel reserve shows no blocked-haul alert.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
