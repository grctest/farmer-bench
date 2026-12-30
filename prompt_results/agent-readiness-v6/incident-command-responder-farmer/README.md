# Incident-command responder farmer — agentic readiness audit

Static source-first audit for `prompts/scenario-prompts/113-incident-command-responder-farmer.md`.
Re-derived from the current tree on 2026-12-28.

## Verdict

**Partially functional (source-verified, not re-probed).** The incident-response loop is
wired end-to-end — `INCIDENT_PLAYBOOKS`, `openIncident`, `respondToIncident`,
`incidentContainmentRate`, `advanceIncidentsNight`, `incidentAlerts` and
`emergencyResponseToolEntries` all have live callers and the response grade is advisory.
It is not ready as a standalone "incident command" strategy because four gates still
fail: an agent can invent an incident with no hazard, an escalated incident is reset to
`open` when partially responded to, contained incidents are never archived, and the
response deadline drifts with the response day (all four carried forward from the
remediation notes). Two further source-verified defects were found in this pass: a
same-day duplicate `open_incident` collides on a deterministic id and fails the state
invariant, and the response score is only labelled advisory when no event is linked.

## Fixed configuration (persona)

| Parameter | Value |
|---|---|
| Seed | `incident-command-audit-113` (fixed for this audit; no run executed) |
| Ruleset | `realism_v1` (default run config, `run-config.ts:236`) |
| Opening scenario | default `buildStartingState` (standard farm, year 0) |
| Horizon | 365 days, year index 0, 1,460 phase ticks |
| Evidence basis | `source-verified`; committed-artifact/historical leads only; no `runtime-probed` claims |

No fixed-seed public-dispatcher probe was executed (operator authorization not provided),
so economic profitability is **not** claimed. Source arithmetic can prove the loop is
impossible to complete profitably or reachable; it cannot prove a dispatcher path succeeds.

## Stage verdicts

| Stage | Document | Verdict | Evidence |
|---|---|---|---|
| 1. Trigger | [01-trigger.md](01-trigger.md) | Partially functional — documented kinds only, but `open_incident` needs no hazard; same-day id collision | source-verified |
| 2. Playbook | [02-playbook.md](02-playbook.md) | Functional — 8 distinct kinds with real actions, costs and losses | source-verified |
| 3. Response | [03-response.md](03-response.md) | Partially functional — once-only charge and remaining count work; escalated status resets to `open`; deadline drifts | source-verified |
| 4. Containment | [04-containment.md](04-containment.md) | Partially functional — losses post once and hit cash/NAV, containment bounds loss; per-window not per-day; no archival | source-verified |
| 5. Evidence | [05-evidence.md](05-evidence.md) | Functional as advisory — no ledger/state effect; `responseBasis` mislabels event-linked scores | source-verified |

## Findings at a glance

| ID | Severity | Status | Summary |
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
