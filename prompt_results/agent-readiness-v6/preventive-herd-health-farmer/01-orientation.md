# 01 — Orientation

> Post-remediation (2026-12-31): implemented and verified — see [findings-and-fixes.md](findings-and-fixes.md#implementation-status). The stage text below is the pre-remediation audit snapshot.


**Stage status: Partially functional.** The three read paths exist and are
reachable, but the preventive-health status read is incomplete and can be
misleading: it publishes farm-wide coverage (100 when nothing is scheduled) and
omits the per-herd coverage, fridge state, care ages and disease/quarantine
state the agent needs to plan the season.

Evidence snapshot: 2026-12-29, source-only. No runtime probe.

## Tools traced

| Public tool / action | Registration & availability | Handler → engine | Persisted state / invariants | Observation / alert | Ledger / NAV | Evidence |
|---|---|---|---|---|---|---|
| `get_herd_health_status` (`readOnly: true`, phase `*`, order 94.3, `prerequisite: 'livestock'`, `available: state.livestock.length > 0`) | `herdHealthToolEntries` in `src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries`; in `LIVESTOCK_ONLY_TOOLS` (`registry.ts#availableToolsForState`); generated read schema keeps `herd_id`/`herdId` | inline handler reads `herdId`/`herd_id`; defaults to `state.livestock[0]`; returns `tasks`, `due`, `coveragePct` | reads `herd.healthProgramme.tasks`; `assertStateInvariants` → `invariants-extra.ts` caps tasks at 12, validates `dueDay` 1..365, `dueYearIndex >= 0`, `result` 0..1 | returns raw `HealthTaskRecord[]` plus `dueHealthTasks` filtered to the herd; no fridge/care/disease fields | none (read-only) | `source-verified` |
| `get_herd_status` (`readOnly`, phase `*`) | `foundation.ts:148`; `available: livestock`; reaches `herdStatus` at `foundation.ts:315` | `herdStatus` in `src/farmbench/tools/registry/foundation.ts#herdStatus` | reads live herd state, no mutation | includes `fridge: { tempC, excursions }` (`herd-work.ts#herdWorkFor`), `saleEligibility`, `drench` resistance, `care`-derived fields elsewhere in the observation, `procedure` | none | `source-verified` |
| `get_observation` (`readOnly`, phase `*`) | `observe.ts#observeToolEntries` order 0 | `buildObservation` in `src/farmbench/engine/observe.ts#buildObservation` via `observe-views.ts#buildObservationTail` | read-only; caches by state identity | merges `herdHealthAlerts(state)` (severity `high` past 30 days overdue, `enablingTool: 'run_herd_diagnostic'`) and `herdWorkAlerts(state)` (`enablingTool: 'manage_herd_work'`); publishes `herdWork` view (sessions, fridgeTempC, fridgeExcursions, vaccineEfficacy) | none | `source-verified` |

### Exact schema (generated, read-tool narrowing)

`get_herd_health_status` provider schema properties (from
`fallbackArgKeysFor` + `readToolArgKeys`, generated in `registry.ts`):
`cursor, days, from_day, guardianHerdId, guardian_herd_id, herd_id, limit, mode, programmeId, to_day, work_order_id, year_index, zone_id`.
`herdId` is accepted at the validation boundary through
`aliasExpandedSchema` / `normalizeToolArgKeys`, even though only `herd_id` is
exposed to the provider.

## Evidence matrix

| Check | Symbol / file | Evidence | Outcome |
|---|---|---|---|
| Task schedule & results readable per herd | `herd-health-programme.ts#HEALTH_TASKS`; `registry/herd-health.ts` | `source-verified` | Yes — raw `HealthTaskRecord[]` (kind, status, due, lastDone, result) |
| Due / overdue work visible | `herd-health-programme.ts#dueHealthTasks` | `source-verified` | Yes — capped at 20 farm-wide, then filtered per herd |
| Programme coverage is per-herd | `registry/herd-health.ts` line 166 returns `healthProgrammeCoverage(state)` | `source-verified` | **No** — farm-wide number; returns 100 when nothing is scheduled (PHH-3) |
| Care ages visible | `care.ts#careStatus` via `get_herd_status`/observation | `source-verified` | Partially — `get_herd_health_status` omits; care ages live elsewhere |
| Fridge state visible | `get_herd_status` `fridge: { tempC, excursions }`; `get_observation` `herdWork` | `source-verified` | Yes, but the default is the synthetic 4 °C / 0 excursion shape even when no fridge exists (PHH-8) |
| Disease / quarantine visible | `get_herd_status` `saleEligibility`; observation infection notices | `source-verified` | Partial — no explicit quarantine field on the health-status read |
| Enabling tools named | `herdHealthAlerts` `enablingTool: 'run_herd_diagnostic'`; `herdWorkAlerts` `'manage_herd_work'` | `source-verified` | Yes on alerts; the status tool returns no enabling tool on task rows |
| Rejection paths specific | `run_herd_diagnostic` returns `TASK_NOT_DUE` / `CERT_REQUIRED` | `source-verified` | **No** — both codes are unregistered and become `HARNESS_ERROR` (PHH-1) |

## Notes

- Opening farm already owns `H-001` (60 layers), so `activeDomains` includes
  `livestock` and all three tools are available in phases M/A/E (`*` for the
  reads) from day 1.
- `get_herd_health_status` defaults to the first herd and discloses
  `defaultedToFirstHerd` + `herdIds` when multiple herds exist — good
  orientation behaviour.

## Findings

PHH-1 (High), PHH-3 (Medium), PHH-8 (Low).

