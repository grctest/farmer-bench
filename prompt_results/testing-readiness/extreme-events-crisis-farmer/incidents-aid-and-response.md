# Incidents, aid and response

Docs basis: `lat.md/runner-scripts.md#Emergency response playbooks`,
`lat.md/information-programs.md#Programs`, `#Insurance`, `lat.md/scoring.md`.
Source: `src/farmbench/engine/emergency-response.ts`, `disaster-aid.ts`,
`insurance-engine.ts`, `events.ts`, `src/farmbench/tools/registry/emergency-response.ts`.
Runtime: `/tmp/opencode/probe-events.ts`.

## Incidents and playbooks

`INCIDENT_PLAYBOOKS` (`emergency-response.ts:40`) ships barn_fire, flood, animal_escape,
chemical_spill, power_outage, hail, wind and replant_squeeze, each with ordered actions,
per-action costs, a deadline and a daily loss. `MAX_INCIDENTS` = 12, `MAX_INCIDENT_ACTIONS`
= 8, `MAX_UNMITIGATED_LOSSES` = 4.

Runtime on seed 1, barn fire:

- `openIncident` created `INC-0-1-<draw>`, appended a `NOTICE-<id>` high-severity notice and
  reported deadline day, daily loss and `respond_to_incident` as enabling tool.
- Responding to all three actions charged `repairs` and marked the incident contained
  (`incidentContainmentRate` 100). A repeated action was refused with `PRECONDITION_FAILED`.
- A fully contained incident was never loss-charged, even when aged past its deadline.
- A partially responded incident (one of three actions) was charged exactly once:
  one balanced `losses`/`cash` posting, positive and strictly below the 45,000-cent full
  daily loss, with status flipped to `escalated`.
- Re-running `advanceIncidentsNight` at the same clock posted nothing more: the once key
  `incidentLossOnceKey(incident, deadlineKey)` and the persisted deadline list make the
  charge idempotent, and a dropped marker heals from the journal instead of re-charging.

This matches `lat.md`: one unmitigated-loss charge per missed deadline, containment reduces
up to 75%, escalation is 1.5x on later playbook actions.

## Disaster aid

`evaluateDisasterAid` (`disaster-aid.ts:379`) requires a linked catalog event on the loss day,
a 30-day notice clock measured from the persisted loss to the persisted filing,
`DISASTER_AID_DOCUMENT_IDS` documents that agree with the state-backed filing, acres within
the farm's real acreage (and an optional event cap), a shared per-event recovery cap and a
funded pool. Payment is `min(acres x rate, pool, remaining cap)` and the receivable is due
`min(365, reportedDay + 45)`.

Runtime on seed 1 with an armed drought event and a recorded filing:

| Input | Code |
|---|---|
| no matching event | `UNLINKED_EVENT` |
| event covers loss day 1 | `disasterEventActiveOnDay` true |
| 20 acres, all documents, filed day 1 | `OK`, 240,000 cents, due day 46 |
| filed day 40 | `LATE_NOTICE` |
| only one document | `MISSING_DOCUMENT` |
| 9,999 acres | `INVALID_LOSS` (filing/clock disagreement) |

The per-acre feed rate is 12,000 cents (grazing 6,000); pools are 3,000,000 / 1,500,000
cents; the recovery cap is a function of acres. Caller-supplied documents and loss day are
hints: when a state-backed filing exists they must match it or the claim is refused
(`UNVERIFIED_DOCUMENT` / `INVALID_LOSS`).

## Crop-loss insurance notice

`reportCropLossNotice` / `cropClaimReadiness` in `insurance-engine.ts` enforce the 72-hour
notice window and the adjuster hold (`insurance-engine.ts:1002,1068,1132`). The policy's own
calendar (sales closing, acreage report, premium due, Dec 10 cutoff) is read from persisted
policy fields, and an indemnity is refused for cancelled/lapsed coverage or unplanted acres
(`lat.md/information-programs.md#Insurance`). Read-side status is advisory; settlement stays
with the Night pass. Not separately runtime-probed in this pass (no policy was created).

## Response scoring

`scoreEventResponse(staged, response)` (`events.ts:1382`) returns 0..1:

| Response | high active | high warning |
|---|---|---|
| mitigated | 1 | 1 |
| monitored | 0.6 | 0.6 |
| none | 0.2 | 0.4 |
| ignored | 0 | 0 |

Runtime-probed. Its only consumer is `src/farmbench/tools/registry/emergency-response.ts:92`,
where it is returned as `responseScore` tool data. A source-wide grep finds no reference in
`engine/scoring.ts` or `runner/conduct.ts`; the separate `disaster-recovery-view` response
score is an action-completion percentage, not this function. Ignoring events is therefore
punished economically (losses, stock-outs, incident charges, aid loss) but not graded in the
benchmark score - see E-3.
