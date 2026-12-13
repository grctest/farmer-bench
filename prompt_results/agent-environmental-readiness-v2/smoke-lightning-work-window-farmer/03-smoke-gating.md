# Stage 3 - Smoke gating

**Contract:** does a seeded smoke restriction actually block spray and outdoor work when the index
is high?

**Result:** yes. Smoke at or above 55 closes spray, harvest and outdoor verdicts, booking refuses a
closed spray/harvest window, and dispatch holds orders. The draw is uncalibrated (P18-M1) and the
alert stream is thin. No runtime probe was run.

## Source chain

- Flag: `workWindowForDay` draws `smoke` uniformly on `weather.ops` and publishes
  `smokeIndex = round(smoke*100)` (`src/farmbench/engine/work-windows.ts:105`, `:114-124`).
- Event bump: a `wildfire_smoke` event raises the cached index to
  `WILDFIRE_SMOKE_INDEX = 80` when it opens (`src/farmbench/engine/events.ts:739`, `:1009-1019`) and
  in `assessWorkWindow` when events plus a completed tick are supplied
  (`work-windows.ts:216-227`); the scheduler also applies it on dispatch
  (`src/farmbench/engine/scheduler/index.ts:594-606`).
- Verdict: `assessWorkWindow` sets smoke `closed` at >= 55 and `marginal` at >= 35
  (`work-windows.ts:228-233`); a closed smoke status yields code `SMOKE_RESTRICTED` for all three
  operations unless lightning/trafficability ranks higher (`work-windows.ts:234-301`).
- Booking: `closedWindowBlock` (`src/farmbench/tools/registry/field-work.ts:187-224`) refuses with
  `PRECONDITION_FAILED` and data `{ code: WORK_WINDOW_CLOSED, reason, reasons, enablingTool, day,
  restartDelayHours }`; used by the spray handler (`field-work.ts:384-390`) and the harvest
  handler (`field-work.ts:682-690`).
- Dispatch: `workWindowGateForDispatch` (`scheduler/index.ts:623-633`) holds orders through
  `autoResumeDecision` (`scheduler/carry-over.ts:695-720`).
- Alert: `workwindow:smoke` at >= 55 with `enablingTool: manage_work_windows`
  (`work-windows.ts:390-399`), surfaced in observation (`observe-views.ts:4416`).

## What works

- Smoke is a real seeded driver and it blocks all three operation classes, including night crew
  work (`labor-system.ts:589-592` maps `night_work` to outdoor).
- The refusal carries the canonical code, the reason list, the enabling tool and the cached day, so
  an agent can act on it.
- Wildfire smoke is realised by the event system and can raise the index to 80, above the ordinary
  draw band.
- The marginal band is retained in the status even though it does not block.

## What is weak or missing

1. **P18-M1 - uniform draw.** ~45% of days close and ~20% are marginal; smoke is the dominant
   restriction rather than a rare hazard (`work-windows.ts:105`).
2. **P18-L2 - no marginal advisory or trafficability alert.** The alert stream only fires at >= 55
   and for lightning (`work-windows.ts:374-408`); a marginal 35-54 day and a trafficability-only
   closure produce no alert.
3. **P18-L3 - no event attribution.** The alert message `Air quality index N restricts outdoor work`
   (`work-windows.ts:394-398`) cannot distinguish a wildfire-driven index from a seeded draw, so an
   agent cannot tell whether the restriction will lift with the event.
4. **No smoke-health settlement.** Smoke only gates work; there is no worker-exposure cost or
   incident path, so the only cost of a closed day is delay (see `07-profit.md`).
5. The cached smoke index is tomorrow's after the Night pass; the tool read does not label it
   (P18-M2).

## Fix

- P18-M1: skew the draw (see `02-window-computation.md`).
- P18-L2/L3: add `workwindow:smoke-marginal` at 35-54 and include `source: 'wildfire' | 'seeded'`
  plus the active event id in the smoke alert data.

## Regression scenarios

- **Positive:** a smoke index of 40 produces a marginal advisory, and during a wildfire the alert
  names the event id; after it expires the alert reverts to the seeded index.
- **Negative:** a clean day (smoke < 35) produces no smoke alert, and the existing >= 55 alert text
  and code are unchanged apart from the optional source field.
