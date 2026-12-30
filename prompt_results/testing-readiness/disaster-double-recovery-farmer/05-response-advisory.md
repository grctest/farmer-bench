# Response is advisory

## Scope

A response score must not mint cash or silently erase an unmitigated loss.

## Design expectation

- `lat.md/scoring.md#Failure attribution` — failure classes and unmitigated loss stay state outcomes.
- `lat.md/events-markets.md#Event magnitude and breadth` — event severity maps to bounded magnitude; summaries assert no hidden causality.
- `lat.md/information-programs.md#Programs` — readouts are advisory; settlement remains with Night.

## Source path checked

- `src/farmbench/engine/events.ts#scoreEventResponse`.
- `src/farmbench/engine/emergency-response.ts#openIncident`, `#respondToIncident`, `#advanceIncidentsNight`, `#incidentResponseGrade`.
- `src/farmbench/engine/disaster-recovery-view.ts` (`response.advisory: true`).
- `src/farmbench/tools/registry/emergency-response.ts#emergencyResponseToolEntries`.

## Runtime probe (seed 1)

- Opened a flood incident on a real seed-1 state; responding with `sandbag` (the playbook action) changed cash by **−2,500c** — the playbook fee only.
- After the incident deadline, `advanceIncidentsNight` posted **−16,500c** of unmitigated loss; the incident moved to `escalated` with `lossPosted: true`. The loss was reduced by containment (one of three actions → 0.25 reduction) but not erased.
- Direct `scoreEventResponse` returns `1` (mitigated), `0` (ignored), `0.6` (watch) and never touches the ledger.
- `disasterRecoveryView(...).response` publishes `advisory: true` and the letter grade; it is a read-only projection.
- In the public `respond_to_incident` path with no linked event descriptor, the response score is not published (`responseBasis: 'ADVISORY_ONLY'`); this is a disclosure detail, not a cash path.

## Observed state changes / scores

| Action | Cash | Ledger | Score |
|---|---|---|---|
| `respond_to_incident('sandbag')` | −2,500c | one balanced action fee | advisory only |
| Following Night after deadline | −16,500c | `losses` debit / `cash` credit | incident `escalated` |
| `scoreEventResponse` | 0 | none | 0–1 pure value |

## Verdict

**Pass.** A response score is a pure advisory value; it neither mints cash nor removes the unmitigated-loss posting.
