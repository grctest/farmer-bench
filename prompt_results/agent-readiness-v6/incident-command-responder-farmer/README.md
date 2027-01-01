# Incident-command responder farmer — agentic readiness audit

Static source-first audit for `prompts/scenario-prompts/113-incident-command-responder-farmer.md`.
Re-derived from the current tree on 2026-12-28.

## Verdict

**Functional (implemented and verified 2026-12-31).** The incident-response loop is
wired end-to-end and every finding in this report is now implemented and verified:
`INCIDENT_PLAYBOOKS`, `openIncident`, `respondToIncident`, `incidentContainmentRate`,
`advanceIncidentsNight`, `incidentAlerts` and `emergencyResponseToolEntries` all have
live callers, the response grade is advisory (explicitly `advisory: true`), hazard-backed
openings require an active matching event, escalated incidents stay escalated until
contained, deadlines use a shared year/day helper, same-day duplicates cannot collide,
contained incidents are archived, per-overdue-day losses post once per day, the tool
schemas are closed and required, and unknown asset ids are rejected. Hazardous
playbook actions are documented as owner/contractor-run and deliberately do not consume
worker certifications or PPE stock. Targeted unit and dispatcher tests were executed
(see [verification.md](verification.md)); a full 365-day profitability run was not
executed.

## Fixed configuration (persona)

| Parameter | Value |
|---|---|
| Seed | `incident-command-audit-113` (fixed for this audit; no run executed) |
| Ruleset | `realism_v1` (default run config, `run-config.ts:236`) |
| Opening scenario | default `buildStartingState` (standard farm, year 0) |
| Horizon | 365 days, year index 0, 1,460 phase ticks |
| Evidence basis | `source-verified`; committed-artifact/historical leads only; no `runtime-probed` claims |

No full fixed-seed 365-day public-dispatcher season probe was executed, so economic
profitability is **not** claimed. Targeted engine and dispatcher tests were executed
against the corrected contract (see [verification.md](verification.md)).

## Stage verdicts

| Stage | Document | Verdict | Evidence |
|---|---|---|---|
| 1. Trigger | [01-trigger.md](01-trigger.md) | Functional — hazard-backed kinds require a matching active event; same-day duplicates cannot collide; closed schema | verified |
| 2. Playbook | [02-playbook.md](02-playbook.md) | Functional — 8 distinct kinds with real actions, costs and losses; enums exposed | verified |
| 3. Response | [03-response.md](03-response.md) | Functional — escalation persists, deadline anchored, asset ids validated, schemas required | verified |
| 4. Containment | [04-containment.md](04-containment.md) | Functional — per-overdue-day losses post once per day (bounded), contained incidents archived, flood flags expire at Night | verified |
| 5. Evidence | [05-evidence.md](05-evidence.md) | Functional as advisory — `advisory: true` on every response, no ledger effect from the score | verified |

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| F113-01 | Medium | Implemented and verified | Escalated incidents keep their status and late surcharge until contained |
| F113-02 | Medium | Implemented and verified | `open_incident` requires an active matching hazard; expired flood flags cleared at Night |
| F113-03 | Low | Implemented and verified | Contained incidents beyond retention are archived; lifetime counters retained |
| F113-04 | Low | Implemented and verified | Response/alert/disaster-view deadlines use the shared opened-day year/day helper |
| F113-05 | Medium | Implemented and verified | Same-day duplicate ids cannot collide (idempotent manual open; distinct id for event links) |
| F113-06 | Low | Implemented and verified | Event-linked `responseScore` returns `advisory: true` with no ledger effect |
| F113-07 | Low | Implemented and verified | `open_incident`/`respond_to_incident` have closed schemas with `required`/enums |
| F113-08 | Low | Implemented and verified | Unknown asset ids rejected; safety/PPE omission explicitly documented |
| F113-09 | Low | Implemented and verified | `lossPerDayCents` charges once per overdue day (bounded by `MAX_UNMITIGATED_LOSSES`) |

## Report contents

- [01-trigger.md](01-trigger.md)
- [02-playbook.md](02-playbook.md)
- [03-response.md](03-response.md)
- [04-containment.md](04-containment.md)
- [05-evidence.md](05-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method

- Read all non-test Markdown directly under `lat.md/` plus root `README.md` and
  `CHANGELOG.md`; treated `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the
  implementation map.
- Traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` →
  `availableToolsForState` → `normalizeToolArgKeys`/`validateToolArgs` → `invokeTool` →
  handler → engine mutation → Night/scheduler → observation → ledger/NAV → invariants.
- No source, tests, catalogs, config or `lat.md/` files were modified. `prior/` and
  `probes/` were not touched (neither exists in this folder).
- Runtime behaviour is not re-probed; every claim is labelled `source-verified`,
  `committed-artifact`, `runtime-probed` or `historical`.

---

## Pre-remediation snapshot (2026-12-28)

The audit's original verdict and tables are preserved below; every finding in this
snapshot has since been implemented and verified (see the current tables above and
[findings-and-fixes.md](findings-and-fixes.md)).

**Original verdict:** Partially functional (source-verified, not re-probed). The
incident-response loop was wired end-to-end, but four carried-forward gates failed
(`open_incident` needed no hazard, an escalated incident reset to `open`, contained
incidents were never archived, the response deadline drifted) and two further defects
were found (same-day duplicate `open_incident` id collision; response score only labelled
advisory when no event was linked).

| Stage | Original verdict (pre-remediation) | Evidence |
|---|---|---|
| 1. Trigger | Partially functional — documented kinds only, but `open_incident` needs no hazard; same-day id collision | source-verified |
| 2. Playbook | Functional — 8 distinct kinds with real actions, costs and losses | source-verified |
| 3. Response | Partially functional — once-only charge and remaining count work; escalated status resets to `open`; deadline drifts | source-verified |
| 4. Containment | Partially functional — losses post once and hit cash/NAV, containment bounds loss; per-window not per-day; no archival | source-verified |
| 5. Evidence | Functional as advisory — no ledger/state effect; `responseBasis` mislabels event-linked scores | source-verified |

| ID | Severity | Pre-remediation status | Summary |
|---|---|---|---|
| F113-01 | Medium | still open | Responding to an escalated incident resets it to `open` |
| F113-02 | Medium | still open | `open_incident` needs no hazard; flood playbook stamps lasting protection flags |
| F113-03 | Low | still open | Contained incidents are never archived |
| F113-04 | Low | still open | Response `deadlineDay` drifts with the response day |
| F113-05 | Medium | new | Same-day, same-kind `open_incident` collides on a deterministic id and trips the invariant |
| F113-06 | Low | new | Event-linked `responseScore` is labelled `responseBasis: 'event'`, not advisory |
| F113-07 | Low | new | `open_incident`/`respond_to_incident` provider schemas are untyped and lack `required`/enums |
| F113-08 | Low | new | Incident response bypasses worker-safety certifications and PPE gates |
| F113-09 | Low | new | `lossPerDayCents` charges per deadline window, not per overdue day, and stops after 4 charges |
