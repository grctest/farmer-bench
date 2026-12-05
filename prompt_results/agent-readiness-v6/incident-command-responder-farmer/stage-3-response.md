# Stage 3 — Response (`respondToIncident`)

**Verdict: implemented — each action applies once, costs post once,
remaining-action count is correct. Late-premium and deadline reporting are
wrong (INC-04).**

## Evidence matrix

| §3 gate | Evidence (source-verified) | Symbol / file |
|---|---|---|
| Exposed | `respond_to_incident` (M/A/E, 95.2); `get_incident_status` read-only `*` | `tools/registry/emergency-response.ts:44-119` |
| Reachable | Incident must exist; status `open` or `escalated` | `engine/emergency-response.ts:431-437` |
| Executed | Unknown incident/action → `UNKNOWN_ID`/`VALIDATION_ERROR`; repeat action → `PRECONDITION_FAILED`; cash check before posting | `:434-451` |
| Effective | One balanced `repairs` debit / `cash` credit per action at `chargedCents`; asset effect applied same transition | `:452-492` |
| Observable | Result: `contained`, `remainingActions` (recomputed from playbook minus done), `deadlineDay` (**wrong origin**, INC-04), `lossPerDayCents`, `enablingTool`, flood flags | `:507-528` |
| Settled/durable | `IncidentState.actions[]` append-only (≤8), status→`contained` only when `actions.length >= playbook.actions.length` | `:452-467` |
| Repeatable | Second incident charges its own actions once each — bounded by INC-01 cap and INC-02 id collision | `:367-371` |

## Complete trace

Dispatcher → `respond_to_incident` registry handler
(`emergency-response.ts:53-94`): `incidentId`/`action` strings →
`respondToIncident(state, incidentId, action, clock)` → guards in order:
exists (`UNKNOWN_ID`) → status open/escalated (`PRECONDITION_FAILED`) →
action in playbook (`VALIDATION_ERROR`) → `late = status==='escalated'`,
`chargedCents = late ? round(cost*1.5) : cost` (`:441-442`) → not already
done (`:443-445`) → ≤`MAX_INCIDENT_ACTIONS=8` (`:446-448`) → cash ≥ charge
(`INSUFFICIENT_FUNDS`, `:449-451`) → append record `{action, yearIndex, day,
costCents}` → `contained = actions.length >= profile.actions.length`;
**status becomes `'open'` if not contained — including when it was
`'escalated'`** (`:461-467`) → `postLedgerEntry(repairs/cash)` →
`applyPlaybookAssetEffect` → result data. Registry then optionally attaches
`scoreEventResponse` when the incident links to a catalogue event (stage 5).

**INC-04a (late premium bypass, source-derived):** after the first late
(1.5×) action the incident is back to `'open'`, so further actions the same
day charge 1× until the next Night re-escalates it. The premium therefore
prices only the first post-escalation action per night, not all late work.

**INC-04b (deadline origin):** result `deadlineDay = clock.day +
profile.deadlineDays` (`:511`) — i.e. from the *response* day. Observation
and alerts correctly use `openedDay + deadlineDays`
(`observe-views.ts:1643`, `emergency-response.ts:676`). An agent reading only
the tool result sees a deadline that recedes by one day per action.

Containment is all-or-nothing: partial actions never flip status, but they
do reduce Night loss fractionally (stage 4) — `incidentContainmentRate`
(whole incidents contained ÷ all incidents, `:682-689`) therefore reads 0%
for a fully-worked-but-one-action-short incident, while the loss math credits
the partial work. Two different "containment" meanings; both disclosed under
different names (`containmentPct` vs per-night loss formula).
