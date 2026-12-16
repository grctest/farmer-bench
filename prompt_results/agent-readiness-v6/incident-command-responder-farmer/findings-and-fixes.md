# Findings and fixes - incident-command responder farmer

Source-only audit; no runtime probe. Prompt ids F113-01..04 are retained because current source still supports them.

## F113-01 (Medium) - Responding to an escalated incident resets it to `open`

- Claim (source-verified): `respondToIncident` sets `status: contained ? 'contained' : 'open'` (`src/farmbench/engine/emergency-response.ts:500`), and `late` (the 1.5x multiplier) is read only from `status === 'escalated'` (`:459`).
- Effect: after one non-final response the incident loses its escalated flag, so later actions are charged at the base cost and the status history under-reports lateness.
- Fix: preserve escalation, e.g. `status: contained ? 'contained' : incident.status` in `respondToIncident`.
- Positive regression: respond to an escalated incident once and assert the next action still costs 1.5x and the incident stays escalated.
- Negative regression: a fresh open incident still prices at 1x and becomes contained only when all actions are done.

## F113-02 (Medium) - `open_incident` needs no hazard and actions stamp persistent protection

- Claim (source-verified): `openIncident` accepts an optional descriptor (`src/farmbench/engine/emergency-response.ts:364`) and the `open_incident` tool calls it with no event link (`src/farmbench/tools/registry/emergency-response.ts:37`); `applyPlaybookAssetEffect` (`:191`) writes protection/assets that outlive the incident.
- Effect: an agent can manufacture a hazard, then harvest persistent protection (and a `contained` rate) without any real event; it only spends its own cash, so this is self-inflicted rather than a money mint.
- Fix: require a descriptor/event id (or a filed report) for `open_incident`, or mark manually opened incidents `drill` and exclude them from `incidentContainmentRate` and persistent asset effects.
- Positive regression: `open_incident` without an event id returns `PRECONDITION_FAILED` naming the event tool; a drill incident cannot raise containment.
- Negative regression: an event-driven incident still opens and can be contained.

## F113-03 (Low) - Contained incidents are never archived

- Claim (source-verified): `advanceIncidentsNight` skips non-open/escalated records (`src/farmbench/engine/emergency-response.ts:649`) and nothing prunes `contained` entries; `MAX_INCIDENTS` 12 counts them (`:161, :371`). Event-driven creation silently skips when full (`src/farmbench/engine/events.ts:1123-1126`).
- Effect: after 12 contained incidents, later genuine event incidents cannot open within the run.
- Fix: retire `contained` incidents after a bounded retention (e.g. archive to a capped history on Night) before applying `MAX_INCIDENTS`.
- Positive regression: 12 contained incidents followed by an event still opens an incident.
- Negative regression: open/escalated records are never pruned.

## F113-04 (Low) - Response deadline drifts from the published alert

- Claim (source-verified): `incidentAlerts` reports `openedDay + deadlineDays` (`:765`), while the overdue charge waits `deadlineDays` after `lastLossAbsoluteDay` (`:655-658`) and keys losses by a sliding `deadlineIndex` (`:663`).
- Effect: the alert deadline and the actual next-charge window disagree after the first loss, so an agent cannot trust the countdown.
- Fix: anchor both on one absolute deadline list (open day + n*deadlineDays) and publish the next uncharged deadline.
- Positive regression: the alert's deadline equals the next once-key the Night pass will charge.
- Negative regression: a fully contained incident before deadline posts no loss.
