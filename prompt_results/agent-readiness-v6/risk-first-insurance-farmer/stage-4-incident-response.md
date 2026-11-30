# Stage 4 — Incident response

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Partially functional** (F16-02, Low).

## Scope

`open_incident`, `respond_to_incident`, `get_incident_status`; exact playbook actions, cash costs, deadlines, containment, asset effects, one unmitigated-loss charge per missed deadline, recovery after escalation.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | Three incident tools registered once with playbook actions. | `src/farmbench/tools/registry/emergency-response.ts#emergencyResponseToolEntries` | source-verified | Pass |
| Reachable | Incident must be open/escalated; actions checked against `INCIDENT_PLAYBOOKS`. | `src/farmbench/engine/emergency-response.ts#openIncident` / `#respondToIncident:358` | source-verified | Pass |
| Executed | Handlers persist action records, containment and costs; duplicate responses bounded. | `emergency-response.ts#respondToIncident`; `INCIDENT_PLAYBOOKS` | source-verified | Pass |
| Effective | Containment reduces nightly loss; escalation stops further accrual (F16-02). | `emergency-response.ts#advanceIncidentsNight:451-506` / `#incidentContainmentFraction` | source-verified | Partial |
| Observable / recoverable | Incident status and alerts name `respond_to_incident`; severity/deadline fields now carried. | `emergency-response.ts#incidentAlerts:508-545` | source-verified | Pass |
| Settled / durable | Loss posted once and ledger/cash synchronized; no repeat after escalation. | `emergency-response.ts:472-505` | source-verified | Partial |
| Repeatable / economical | Second incident cycle structurally available; loss economics not probed. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** `open_incident`, `respond_to_incident`, `get_incident_status`.
- **Registration / availability predicate:** open/escalated incident; valid playbook action.
- **Handler:** `openIncident` creates record/notice; `respondToIncident` records action, containment and 1.5x late cost.
- **Engine mutation:** incident state and ledger/cash persisted.
- **Scheduler / Night caller:** `advanceIncidentsNight` called from `labor-system.ts:689`.
- **Persisted state / invariants:** incident records bounded by invariants.
- **Observation / alert:** incident alerts with enabling tool and deadline.
- **Ledger / NAV / settlement:** one unmitigated-loss posting on first missed deadline.

## F16-02 (Low) — single charge then escalation

`advanceIncidentsNight:464` guards on `status === 'open'` and sets `status: 'escalated'` (491) after posting one loss. Subsequent nights skip it, so an unmitigated event stops accruing. Fix and regressions in [findings-and-fixes.md](findings-and-fixes.md).

## Positive path

Open an incident, respond within deadline; assert containment, action cost and no loss posting.

## Negative / guard path

Miss two deadlines; currently only one loss posts and status becomes `escalated` (F16-02).

## Findings raised in this stage

- **F16-02 (Low)** — source-verified.

## Evidence caveat

Source-only at `b170effb`; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/emergency-response.ts#MAX_UNMITIGATED_LOSSES`, `src/farmbench/engine/emergency-response.ts#REPLANT_SEED_UNITS`, `src/farmbench/engine/emergency-response.ts#REPLANT_YIELD_FACTOR`, `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy`. Historical stage analysis above is retained; no runtime probe was run.
