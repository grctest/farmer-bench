# Stage 4 — Pre-expiry imagery alerts

**Question:** does `imageryAlerts` fire before expiry rather than only after a record is stale?

## What works (source-verified)

`src/farmbench/engine/imagery.ts#imageryAlerts` (lines 364–381):

```
const now = infoDate(state.clock.yearIndex, state.clock.day);
orders.map(o => ({o, days: imageryDaysToExpiry(o, now)}))
      .filter(({days}) => days < 0 || days <= IMAGERY_EXPIRY_WARNING_DAYS)  // 2
      .map(... enablingTool: 'order_imagery', daysToExpiry: days,
            severity: days < 0 ? 'medium' : 'low');
```

- Fires at `days <= 2` (pre-expiry: 2, 1, 0) **and** after expiry (`days < 0`). `daysToExpiry` uses `compareInfoDates` on the full dated expiry (`imageryExpiry`, which honors `validUntilYearIndex`), so a year-boundary order is correct.
- Every alert names `order_imagery`, the tool that buys a replacement reading. `lat.md/crops.md#Precision imagery and decision support` says alerts fire `IMAGERY_EXPIRY_WARNING_DAYS` (2) days before expiry; implementation matches.
- Wiring: `observe-views.ts` line 5055 fans `imageryAlerts(state)` into `alertFanIn`; `buildObservation` (`observe.ts` line 4679–4687) merges it into `Observation.alerts`; `tools/registry/imagery.ts#get_imagery_status` also publishes `alerts`, `stale` and `expiringSoon` counts (lines 97–104).

## What is broken / missing

- **F6 (low):** `ImageryAlert` carries `daysToExpiry` but **no `deadlineDay`**, and pre-expiry severity is `low`. `providers/prompt.ts` keeps only 25 alerts; the deadline floor that rescues overflow alerts requires `deadlineDay !== undefined` (lines 718–724). A busy round can therefore drop the imagery warning before the agent sees it. A multi-day `sleep` can cross the 2-day window entirely because no `DeadlineObservation` names imagery expiry.
- **F3 (low):** the status readout still publishes `imageryAdvice(order)` for an expired order (it does include `fresh: false`), so the alert and the advice row disagree with `applyImageryPrescription`'s refusal.

## How to fix

Add `deadlineDay` to `ImageryAlert`, raise severity at `daysToExpiry <= 1`, and publish imagery expiry as a `DeadlineObservation` for sleep wake logic; gate the status advice on `imageryFresh`. Exact symbols in [findings-and-fixes.md](findings-and-fixes.md#F6).
