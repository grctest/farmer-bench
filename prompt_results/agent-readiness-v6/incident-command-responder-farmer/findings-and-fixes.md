# Findings and fixes

All findings are **source-verified**; no runtime probe was run.

## F113-01 - Medium - Responding to an escalated incident silently resets it to `open`

- **Where:** `src/farmbench/engine/emergency-response.ts#respondToIncident:493-499`
  (`status: contained ? 'contained' : 'open'`).
- **What:** an incident that has missed its deadline is `escalated` and its
  responses cost 1.5x. One response action rewrites the status to `open`, so the
  next action is charged at the base rate and the escalation is no longer
  visible to the agent or to any readout.
- **Fix:** preserve `escalated` when it was already escalated:
  `status: contained ? 'contained' : incident.status`.
- **Positive regression:** an escalated flood incident responded to twice
  charges 1.5x for both actions and remains `escalated` until contained.
- **Negative regression:** an open incident stays `open` after a partial
  response, and a contained incident refuses further actions with
  `PRECONDITION_FAILED`.

## F113-02 - Medium - `open_incident` needs no hazard, and playbook actions stamp persistent protection

- **Where:** `src/farmbench/tools/registry/emergency-response.ts:19-43`
  (unconditional open); `src/farmbench/engine/emergency-response.ts#applyPlaybookAssetEffect:254-282`
  (`floodSafe` on every machine, `floodProtected` on every structure, `coldStore`
  on every structure).
- **What:** an agent can open a `flood` incident on a dry day, run
  `move_machinery`/`sandbag`, and carry full-equipment flood protection until the
  next flood consumes it (`src/farmbench/engine/infrastructure-assets.ts#applyFloodAssetExposure`
  clears the flags only when a flood damages assets). The same path sets
  `coldStore` on every structure. No event backs the protection.
- **Fix:** bind these stamps to a persisted hazard (`eventId` present and active),
  or give them a through-day/year expiry like
  `src/farmbench/engine/infrastructure-assets.ts#protectAssetsFromFlood`.
- **Positive regression:** opening a flood incident without an active flood and
  responding `move_machinery` does not set `floodSafe` (or sets it with a same-day
  expiry).
- **Negative regression:** a real flood event handoff still lets the actions
  protect the assets for that event and consume the flags once.

## F113-03 - Low - Incidents are never archived; contained records exhaust the cap and dilute containment

- **Where:** `src/farmbench/engine/emergency-response.ts#openIncident:370-373`;
  `#incidentContainmentRate:762-770`.
- **What:** contained incidents stay in `extendedSystems.incidents` forever.
  After 12 incidents `open_incident` returns `RECORD_CAP_EXCEEDED`, and the
  containment rate mixes all seasons.
- **Fix:** archive or expire contained incidents (e.g. retain the current and
  prior year, or drop contained records at year rollover) and report containment
  for the current year.
- **Positive regression:** after a year rollover a contained prior-year incident
  no longer counts against the 12-record cap or the current containment rate.
- **Negative regression:** open/escalated incidents persist across the year
  boundary and still charge at Night.

## F113-04 - Low - `respond_to_incident` reports a deadline that moves with the response day

- **Where:** `src/farmbench/engine/emergency-response.ts#respondToIncident:550`
  (`deadlineDay: clock.day + profile.deadlineDays`) versus
  `#incidentAlerts:757` (`openedDay + deadlineDays`) and the loss clock
  (`opened` absolute day).
- **What:** the same incident reports a different deadline from the response
  result than from the alert and the Night charge. An agent that plans from the
  response result is misled by the days already elapsed.
- **Fix:** return `incident.openedDay + profile.deadlineDays` in the response
  data.
- **Positive regression:** responding on day 4 to an incident opened on day 2
  with a 1-day deadline reports the same deadline day as the alert (day 3) and
  correctly shows it overdue.
- **Negative regression:** a fresh incident on its open day reports
  `openedDay + deadlineDays`.

## F113-05 - Low - Prompt cites a nonexistent symbol for the NAV read

- **Where:** prompt section 4 cites
  `src/farmbench/tools/registry/events.ts#computeNav`; the real symbol is
  `src/farmbench/engine/scoring.ts#computeNav`.
- **What:** documentation drift; no code defect.
- **Fix:** update the prompt/spec reference.
- **Positive regression:** `lat locate computeNav` resolves the scoring symbol.
- **Negative regression:** n/a (documentation only).
