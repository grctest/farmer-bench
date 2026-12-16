# Findings and fixes - compound disaster campaign

Severity-ranked, source-verified unless labelled otherwise. No runtime probe.

## High

### H1. Arming a campaign with a past start day charges the retainer and silently skips elapsed steps

- Evidence: `src/farmbench/engine/events.ts#armDisasterCampaign` validates only
  `1 <= startDay <= 365` and posts the retainer; `createEventSystem` fires a
  campaign step only when `step.startDay === clock.day` (lines ~880-882).
- Impact: cash is spent for hazards that can never fire; the agent gets no
  warning.
- Fix: reject `startDay < clock.day` with a new `CAMPAIGN_START_IN_PAST` code
  (or clamp to today and reprice the retainer), and report the next unelapsed
  step in the arming result.

## Medium

### M1. Raw step severity is persisted but never priced

- Evidence: campaign steps store `rawSeverity: step.severity` (events.ts line ~907) and a coarse label; `src/farmbench/engine/events-breadth.ts#eventLossCents` calls `eventMagnitude(eventId, severity)` with the label.
- Fix: pass `rawSeverity` through `eventMagnitude` (it already interpolates a supplied band) and keep the label only for display.

### M2. Compound readers take the first active event, not the maximum

- Evidence: `events.ts#compoundLossFactor` uses `.find(...)?.compoundFactor ?? 1` over active events; agronomy consumes it (line 2030).
- Fix: reduce with `Math.max` over active stamps (clamped to 2), or recompute from `activeHazardCount`.

### M3. Compound stamps are frozen at event creation

- Evidence: `compoundFactor` is assigned when an event is created (lines 917-922) and never updated as more hazards start.
- Fix: refresh stamps on every creation (map over active events) or derive at read time.

### M4. No campaign is armed by default

- Evidence: `runConfig.activeDisasterCampaign` is optional and set only by the arm tool or an explicit run-config selection.
- Impact: the persona's scenario never occurs unless the agent chooses it (and may not know the option).
- Fix: expose the campaign catalogue and the arming tool prominently (the events readout lists them), or add a difficulty/scenario preset that arms one.

## Low

### L1. Steps without a matching incident playbook

- Evidence: `price_spike` and `fuel_shortage` campaign steps have no entries in `INCIDENT_PLAYBOOKS`.
- Fix: add market/outage playbooks or document that only some steps are actionable.

### L2. Retainer price is flat

- Evidence: `DISASTER_CAMPAIGN_ARMING_COST_CENTS` is one constant for every campaign.
- Fix: derive the retainer from the campaign's step count and severity.

## Checked and working

- Campaigns are catalogued with deterministic schedules, and active steps are exposed to the agent.
- Steps materialise as deduped events with bounded duration and a compound stamp.
- `compoundEventFactor` amplifies overlapping hazards and is capped at 2x.
- Incident playbooks are registered tools with real costs and once-keyed settlement.
- The replant squeeze ends the campaign with a time-bounded replant decision.
