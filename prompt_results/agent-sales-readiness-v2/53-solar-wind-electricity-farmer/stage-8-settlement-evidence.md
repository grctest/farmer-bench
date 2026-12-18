# Stage 8 - Settlement and evidence

- Status: **value lands in cash when invoked, but the one-year NAV is negative
  and the final-week observation crashes**, so the last-day settlement window is
  not reliably reachable in a provider run.
- Docs: `lat.md/enterprise-economics.md` (Final energy settlement guards),
  `lat.md/scoring.md` (NAV and outcomes), `lat.md/tools.md` (Observations),
  `lat.md/simulation.md` (Phase clock).
- Seed: `1`. Probes: NAV before/after convert+settle+export at day 365;
  `get_observation` on days 359, 360 and 365; direct `buildObservation` stack.

## What works

- The cash chain is real and once-keyed. Probe on a 1-acre solar site at day
  365:

  | step | NAV cents | delta |
  |---|---|---|
  | opening | 22,619,000 | - |
  | convert (900,000c capital, 540,000c structure, 90,000c payable) | 22,169,000 | -450,000 |
  | `settle_energy_contracts` | 22,238,984 | +69,984 |
  | `sell_power_export` | 22,308,976 | +69,992 |
  | total | | **-310,024** |

  Cash moved 10,000,000 -> 9,239,976. Both revenue legs are weather-derived
  (stage 2) and both are guarded by ledger once keys (stage 5).
- The decommission payable is priced at par in both NAV bases through
  `src/farmbench/engine/scoring.ts#outstandingObligationsCents` and discharged by
  `retireDiversifiedEnterprise` (stage 7).

## What is broken or missing

1. **`buildObservation` throws for the last six days of every season.** Probe
   `get_observation` (seed 1):
   - day 359: OK
   - day 360: `HARNESS_ERROR: day must be between 1 and 365` - stack
     `dailyWeather` <- `v6ObservationViews` (`src/farmbench/engine/observe.ts`,
     lines 568-570: `[0..6].map(offset => dailyWeather(seed, clock.day + offset))`
     has no year wrap).
   - day 365: `HARNESS_ERROR: targetDay must be between 1 and 365` - stack
     `forecastWeather` <- `forecastWeatherWithConfidence` <-
     `environmentalReadinessAlerts` (`src/farmbench/engine/observe-alerts.ts`,
     lines 1728-1733: `clock.day + 1` passed as `targetDay`).
   Since `src/farmbench/providers/prompt.ts#buildDayPrompt` reads
   `src/farmbench/engine/observe.ts#cachedObservation` (prompt.ts line 523), a
   provider day cannot be assembled in that window. The only day the energy
   contract can settle is inside it.
2. **No settlement evidence in the run record unless the agent acts.** With no
   Night hook and no deadline, a run that does not call the tool records no
   energy revenue, while the conversion write-down and the decommission payable
   are already in NAV. The observation carries no energy deadline to act on
   (stage 1), and after settlement the export meter is not priced in NAV until
   `sell_power_export` is called.
3. **The horizon and the asset life disagree.** The probed one-year NAV delta is
   -310,024c per acre; at ~139,976c/acre/year of revenue the capital is
   recovered in year three or later, outside the 365-day scored horizon. An
   agent optimizing NAV is correct to never convert.

## Fix

- Wrap the day arithmetic in `v6ObservationViews` and
  `environmentalReadinessAlerts` onto the next year
  (`absoluteRunDay`/`clockAtTick` already exist in `src/farmbench/core/calendar.ts`
  and `src/farmbench/engine/clock.ts`), and add a regression probe for
  `get_observation` on days 359-365.
- Add a day-365 settlement deadline (or Night pass) and a persistent export
  alert, so the cash chain does not depend on an unobservable final-day call.
- Prorate or delay settlement to a year of operation (stage 5) and rebalance the
  one-year economics (stage 4) if energy is meant to be a viable season lever.
