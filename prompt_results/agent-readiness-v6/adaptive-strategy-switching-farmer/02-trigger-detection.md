# Stage 2 — Trigger detection

**Header:** seed `1` (declared, not executed) · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · source-only audit, runtime not re-probed.

**Stage verdict: Partially functional.** Every signal source the persona needs
(weather forecast, events, market reports, plan alerts, notices/deadlines) is
published with dated information, and the decision windows are encoded in the
engine rather than prose. What cannot be established from source alone is that
a specific signal arrives *before* its window closes on a given seed; no run was
executed. The one structural gap found here is discovery: the opportunity list
does not point at the pivots this persona is meant to take (AS-08).

## Evidence matrix

| Gate | Public tool / action | Schema & registration | Handler (source symbol) | Engine mutation / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Evidence class | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `get_weather_forecast` | `observeToolEntries`, order 5, phase `*` | `forecastWeatherWithConfidence` (`engine/weather.ts`) | None | None | 7-day point forecast; premium subscription unlocks the detailed band; `availableDays = min(days, 365 - day)` | None | source-verified | Exposed |
| Reachable | `get_weather_forecast` | Requires `days` 1–7 and a dispatcher seed | Same | `createRun` publishes `runConfig.weatherSeed` (`publishWeatherSeed`) | None | `WEATHER_SEED_UNAVAILABLE` only for a seed-less direct call | None | source-verified | Reachable |
| Effective | weather → planting / spray / harvest decisions | `get_weather_forecast`, `manage_work_windows`, planning helpers | `plantingWindowsForCrop`, `plantingWindowDeadlines`, `outsideCatalogWindowWarning`, `plantingFrostStandFails` (`tools/work-order-planning.ts`) | Work-window Night cache (`advanceWorkWindowNight`) gates spray/harvest | Crop catalog window, final planting day, soil-temperature gate | Deadline observations name `plant_field`; `WORK_WINDOW_CLOSED` carries reason codes | None | source-verified (helpers), not re-probed (arrival timing) | Partial |
| Exposed / Reachable | `get_events` | `eventsToolEntries`, events domain, phase `*` | Reads `state.events` | Event lifecycle advanced by `createEventSystem` | Windows persisted as `startTick`/`expiresAtTick`; inclusive start, exclusive expiry | `EVENT_WATCH`/`EVENT_WARNING` notices with days-to-onset and affected systems | None | source-verified | Functional |
| Exposed / Reachable | `manage_markets` | `marketRhythmToolEntries`, markets, `M/A/E` | `enableMarketRhythm`, `marketRhythmStatus`, cash bid, weight advice | `advanceMarketRhythmNight` applies report steps | `appliedReports` marker `id@yearIndex`; notices deduped by stable id | Four report days: day 90 planting intentions, 190 crop progress, 210 livestock-on-feed, 250 supply/demand | None | source-verified | Functional |
| Exposed / Reachable | program / insurance deadlines | `get_programs`, `get_insurance_status`, `get_upcoming_obligations` | `fsaPaymentReadout`, `policyDeadlineDay`, `upcomingObligationItems` | Night sweeps (`insuranceBillingNight`, `postFsaArcPlc`) | Policy deadlines persisted per policy; acreage report keyed by year | Named deadline observations on a 60-day horizon | Premium/payment reads are advisory | source-verified | Functional |
| Effective | loss signal → claim | `report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial` | `reportCropLossNotice`, `cropClaimReadiness`, `insuranceAppealDecision` | `insuranceSettlementNight` (day 365) | Claim fields mirrored by `assertInsuranceState`; 72-hour notice, adjuster hold, Dec 10 window | `CLAIM_LATE`, `INSURANCE_CLAIM_FILED`, `INSURANCE_CLAIM_LATE`, `INSURANCE_CLAIM_BLOCKED` | Indemnity posts at settlement | source-verified (gates), not re-probed (end-to-end) | Partial |
| Effective | lease decision window | `give_lease_notice`, `request_rent_renegotiation`, `decide_rent_renegotiation` | `leaseNoticeRequiredDay`, `missedNoticeRecurrenceDay`, `renewLeasesOnNoticeDay` | `leaseRentNight` | Notice entries are term-scoped and cleared on renewal/termination | `LEASE_NOTICE_GIVEN`; deadline observations | Rent posts days 1/215 | source-verified | Functional |
| Effective | pollination window | `manage_bees action=offers/accept_contract` | `manageApiaryContracts` | Apiary Night system reconciles bloom/spray | `assertApiaryContracts`: window days, accepted before start, unique colony | Contract due-day observation; `APIARY_CONTRACT_CANCELLED` | Deposit at signing; settlement at end | source-verified | Functional |
| Observable | all triggers | — | `buildObservation`, `namedDeadlines`, `selectPromptAlerts` | Night cache | Bounded notice slices | Critical alerts, deadlines, opportunities; prompt keeps 8 critical alerts / 8 deadlines | NAV only | source-verified | Functional |
| Recoverable | rejected trigger actions | Tool result envelopes | Handlers return stable codes with `enablingTool` where a next action exists | — | State unchanged on rejection | e.g. `WORK_WINDOW_CLOSED`, `ENABLING_TOOL_REQUIRED`, `REFUGE_REQUIRED` | None | source-verified | Functional |

## Trace

1. **Signal sources are dated, not live oracle truth.** Weather forecasts are
   generated from the seeded truth and perturbed by
   `forecastErrorScale(horizonDays) = 0.05 + 0.12 * horizonDays`, with p10/p50/p90
   bands; events are only revealed once staged; market reports step existing
   prices on fixed days; FSA/policy deadlines are read from persisted policy and
   calendar records.
2. **Window arithmetic exists in the engine.** Planting windows convert catalog
   month/day windows to run days and publish the final planting day; insurance
   deadlines come from each persisted policy (`policyDeadlineDay`), not the
   current catalog; lease notice deadlines use `leaseNoticeRequiredDay` with a
   roll-forward for a missed notice; apiary contracts are bounded by
   `startDay`/`endDay` and must be accepted before the start.
3. **A trigger reaches a decision through a tool.** For example a `get_events`
   read showing a hail event plus `get_field_status` can lead to
   `report_crop_loss` while the 72-hour clock is open; a `get_weather_forecast`
   read plus `get_crop_guide` can lead to `plant_field` before the final
   planting day; a `manage_markets` report can lead to a hedge or sale.
4. **Rejections are non-destructive and specific.** Handlers return a code and,
   where one exists, an `enablingTool`; the dispatcher only commits the returned
   state, so a refused call leaves the farm untouched.
5. **What is not proven.** Source proves the gates and the arithmetic; it does
   not prove that on seed 1 a particular signal is emitted early enough for a
   correct agent to act. That needs an authorized fixed-seed dispatcher probe
   (see `verification.md`).

## Stage findings

- **AS-08 (Medium)** is the discovery half of trigger detection: the farmer can
  read the signals, but `get_profit_levers` never suggests establishing a first
  apiary or leasing land, so the two cheapest pivots are absent from the
  decision surface.
