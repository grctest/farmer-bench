# Stage 4 - Compounding

Lens: do overlapping hazards genuinely amplify rather than sum or get ignored?
Evidence **source-verified**; no runtime probe.

## What works

- `events.ts#compoundEventFactor` (lines ~1444-1450) returns
  `min(2, 1 + (count - 1) * 0.25)` - 1 alone, 1.25 for two, capped at 2 from five
  hazards. It validates its input.
- `events.ts#activeHazardCount` (lines ~1397-1426) now de-duplicates campaign
  steps by a stable key (`<campaign>-<kind>-<startDay>`), accepts optional
  scheduled steps plus a campaign id, and counts active non-campaign events by
  full id. This is the remediation claim that verified true.
- New events get the factor stamped at creation
  (`events.ts` lines ~917-923), and a compound notice is emitted when > 1
  (lines ~1076-1087).
- The agronomy path consumes `compoundLossFactor` and applies it to the
  thermal-quality deficit (`agronomy.ts` lines ~1620 and ~2020-2032).
- Incident unmitigated losses are multiplied by the same (inline) factor
  (`emergency-response.ts#advanceIncidentsNight` lines ~630-641, ~688-690).
- `eventLossCents` clamps a supplied compound factor to 2 and never exceeds the
  quoted exposure (`events-breadth.ts` lines ~128-149).
- The market price-spike read takes the **maximum** severity over active
  spikes (`market-system.ts` lines ~481-486) - the one reader that already
  does the right thing.

## Re-audit status

- Previous Medium M2 (first active, not maximum) - **still present and now
  duplicated in four places**: `events.ts#compoundLossFactor` (lines
  ~1428-1441), `emergency-response.ts#advanceIncidentsNight` (lines ~630-641),
  `observe-views.ts#projectExternalities` (lines ~2144-2146) and
  `crop-zones.ts#activeEventSeverity` (lines ~1693-1708).
- Previous Medium M3 (stamps frozen at creation) - **still present**; nothing
  refreshes existing stamps (lines ~917-923).
- New Medium N5: `events.ts#eventSeverityMagnitude` (lines ~434-453) caps at 1
  *after* multiplying by the compound factor, and `high` already maps to 1.
  Campaign steps with severity >= 0.75 are all `high`, so the strongest
  hazards are never amplified in structure/machine damage or outage severity.
- New Medium N4: the observation's `compoundFactor`/`activeHazardCount` use a
  raw event count plus incidents and an inclusive expiry, so they disagree
  with the engine and tool readouts.

## Gaps for an agent

- The amplification the agent sees in one readout cannot be reconciled with
  another: `get_disaster_campaign` derives it from de-duplicated scheduled
  steps, `get_observation` from the first active stamp plus incident count, and
  settlement from the first active stamp.
- The amplification is real but narrow: thermal deficit, incident losses and
  storm severity. Hail and wind intensity read the label-only first match
  (`crop-zones.ts#activeEventSeverity`), flood quality is a flat 0.5 whenever a
  flood is active, and none of these channels see the compound stamp
  (`agronomy.ts` lines ~1769-1813, ~2011-2016).
- Because stamps are frozen, an agent that arms a campaign late sees 1.0 on
  early events even while several hazards overlap them.

## Fix

One shared read, e.g.
`compoundFactorFor(state) = compoundEventFactor(activeHazardCount(state))`,
used by agronomy, incidents, observation and severity readers; compute at read
time instead of stamping; apply the factor to final losses (or keep magnitude
uncapped) so `high` hazards can amplify; feed `rawSeverity` into hazard
intensity.
