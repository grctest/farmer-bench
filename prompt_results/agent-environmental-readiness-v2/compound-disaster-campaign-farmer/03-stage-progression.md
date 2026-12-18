# Stage 3 - Stage progression

Lens: does each hazard fire in sequence, is it visible, and does the state it
writes survive? Evidence **source-verified**; no runtime probe.

## What works

- On a Night tick, `events.ts#createEventSystem` (lines ~874-915) materialises
  due campaign steps as events with a deterministic id
  `EV-<year>-campaign-<campaign>-<kind>-<startDay>`, deduped against existing
  events (line ~884), duration in ticks (`durationDays * 4`), a severity label,
  `affectedSystems: ['events','agronomy']`, `campaignId` and `rawSeverity`.
- Steps are ordered by the schedule; the sequence of a campaign is deterministic.
- Campaign events feed real systems downstream: the market price-spike read
  (`market-system.ts` lines ~460-496), grid outage and structure/machine storm
  damage (`events.ts` lines ~1144-1202), flood asset exposure
  (lines ~1203-1224), incident auto-opening (lines ~1102-1143), the disaster
  desk view (`disaster-recovery-view.ts`) and the heat-dome agronomy read
  (`agronomy.ts` lines ~1621-1627).
- Notices are emitted per event plus one `COMPOUND_EVENT_FACTOR` notice when the
  factor exceeds 1 (`events.ts` lines ~1063-1095), and the notice code maps to
  the `get_events` enabling tool (`observe-alerts.ts` line ~4493).

## Re-audit status

- Previous Medium "severity label is coarse (0.7 and 0.74 collapse)" - still
  true for settlement, but **partially addressed** for observation: the label
  is still derived from 0.75/0.4 thresholds (lines ~895-900) while
  `rawSeverity` is persisted, and `summarizeEventBreadth` now interpolates it.
  Priced channels still read the label (M1).
- New: campaign events repeat every year because the armed campaign is never
  cleared and step ids include `yearIndex` (N8).
- New: a step whose `startDay > 365` can never fire (N2), and `activeStages` in
  `get_disaster_campaign` is schedule-derived so it reports such stages as
  active anyway (N3).

## Gaps for an agent

- No catch-up: a step missed because the campaign was armed after its start
  day had already passed is skipped forever with no notice.
- No per-step settlement record linking the fired event to the incident it
  opened beyond the shared `eventId`; the incident board carries it, the event
  readout does not.
- `affectedSystems` is generic (`events`, `agronomy`) for every campaign step,
  so an agent cannot tell from the event which system (market, power, flood)
  is actually implicated; it must map `kind` itself.

## Verdict

**Functional**: stages fire in order and are visible. Loss/visibility edges
remain (N2, N3, N8, M1).
