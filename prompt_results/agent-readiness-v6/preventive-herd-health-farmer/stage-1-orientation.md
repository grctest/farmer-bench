# Stage 1 — Orientation — preventive herd-health farmer

**Stage verdict: Fully functional by source.** Evidence: **source-verified**; runtime **not re-probed**. Parameters (not probed): `--seed 1`, `standard`, default opening scenario, 365 days / 1,460 ticks.

## Evidence matrix

| Public tool / action | Registration & availability | Handler → engine mutation | Observation / recovery | Evidence class |
|---|---|---|---|---|
| `get_herd_health_status`, `get_herd_status`, `get_observation` | `tools/registry/herd-health.ts`, `tools/registry/observe.ts`, `*` | `engine/herd-health-programme.ts#dueHealthTasks:423`, `engine/observe.ts#buildObservation` | task schedules, due/overdue work, results, programme coverage, care ages, fridge state, disease/quarantine, enabling tools | source-verified |

## Complete trace

Status reads disclose schedules, due work, coverage and alerts. The synthetic fridge caveat is PHH-8.

## Findings touching this stage

- **PHH-8 (Low) — synthetic zero-excursion fridge visible in status without recorded state.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
