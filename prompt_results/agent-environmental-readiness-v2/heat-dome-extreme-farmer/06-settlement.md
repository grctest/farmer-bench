# Stage 6 - Settlement

## What works (source-verified)

- The dome's temperature uplift reaches agronomy settlement and therefore the
  heat-stress channel in the daily quality product, the kill gates (flowering
  heat / drought), ET, moisture drydown and pollination timing
  (`weather.ts:2098-2121`; agronomy.ts:1267-1274).
- The pollination band reaches `thermalQuality` and `growthSufficiency`, so it
  settles into `biologicalYieldPerAcre` (`phenology.ts:813-827`, 1013-1024) and
  the harvested lot's yield and revenue.
- Disaster aid is event-linked: `evaluateDisasterAid`-family helpers require a
  live catalog event, filed documents and the acre cap
  (`src/farmbench/engine/disaster-aid.ts`, lines 143-166 and 272+).
- Crop insurance prevented-planting and forage-aid event sets are shared with
  insurance through `insuranceForceMajeureEventIds`
  (`src/farmbench/engine/insurance-engine.ts`, lines 97-134).

## Gaps for an agent

- **`heat_dome` is not an aid or insurance event.** `FORAGE_DISASTER_EVENTS`
  (`disaster-aid.ts:13-20`) and `PREVENTED_PLANTING_EVENT_IDS`
  (`insurance-engine.ts:97-110`) include `heat_wave` but not `heat_dome`, and
  `eventCoversLossDay` rejects any event id not in the forage list
  (disaster-aid.ts:153-157). A real calibrated dome therefore cannot support a
  feed/grazing aid claim or a prevented-planting claim, even though its sibling
  `heat_wave` can (N3).
- **Livestock heat mortality does not settle.** The 1.5% band is declared but
  never read (N15); livestock only see the general heat-window alerts.
- No tool attributes this season's yield loss to the dome for aid evidence: the
  claim documents come from the agent, not from the event record (old stage-6
  Low, unchanged).

## Verdict

**Functional through the temperature and pollination channels; partial through
the declared bands and disaster assistance.** No runtime probe was run.
