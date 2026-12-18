# Stage 7 - Profit

Question: does a fixed-seed 365-day year reward timely close-out and punish neglect?

## What works

- **source-verified** the asymmetry is priced in state: 6,000c (`WINTERISATION_COST_CENTS`) to
  winterise versus 65,000c (`BURST_PIPE_REPAIR_COST_CENTS`) posted at the burst plus a 21-day
  irrigation lock (`BURST_REPAIR_WINDOW_DAYS`). The 65,000c is a real ledger `repairs` debit and a
  `cash` credit, so it reaches NAV.
- **source-verified** the burst also gates real irrigation orders (`pipeBurstIrrigationGate`), so
  the lock is not just a notice.
- **committed-artifact** `docs/reference/scripted-year-baseline.json` records the standard 365-day
  scripted year as unprofitable on all three seeds (profit -23,045,970 / -27,508,202 / -16,597,981
  cents) with zero harvested crop lots. The baseline is a generic scripted year, not a
  winterisation strategy, but it means a profitable year is not demonstrated by any committed
  artifact.
- **committed-artifact** the baseline does contain an `irrigation-winterisation-farmer` lens entry
  (seed 3, metric `nav`, `deltaCents: 142_479`, `pass: true`), so the lens exists in the artifact.

## Gaps

- **F2 (Medium, partially resolved):** the lens is nominal only. `soilLens('irrigation-winterisation-farmer',
  'soil.waterMm + N', FERTILE, DEPLETED, ['winterised', 'burst'])` at
  `src/farmbench/runner/lifecycle-drivers-environmental.ts:1067-1073` goes through `soilLens`
  (`427-441`), which only patches the first field's soil with `FERTILE`/`DEPLETED`
  (`746-761`). Nothing in the transform reads or writes `winterisedYearIndex`, `winterisedDay`,
  `burstUntilDay`, `pivotUniformityPct`, the repair cost or the irrigation lock; there is no forced
  freeze and no day advance. It is mechanically the same lens as `rainfall-regime-farmer` with
  different arm labels, so the committed +142,479c says nothing about the 6,000c-vs-65,000c
  payoff. No winterisation lens exists in `PAIRED_ENVIRONMENTAL_LENSES`
  (`1827-1860`, the 365-day paired list), and the baseline has no winterisation mechanic
  scenario or band.
- **W8 (Low, new):** even with the real mechanic, the 21-day lock begins after day 280
  (early October). Ames-normal October minima are about 6 C and the freeze that triggers the
  burst is more likely in November/December (`src/farmbench/engine/weather.ts:240-257`), i.e. after
  the irrigation season. The lock's yield consequence is uncalibrated and probably small; the
  dominant penalty is the flat 65,000c bill.
- Because the repair is flat (F5), a 40-acre pivot and a 160-acre pivot have identical economics.

## Fix

- Replace the soil patch with a real winterisation transform: stamp
  `winterisedYearIndex`/`winterisedDay` in the careful arm versus leaving them absent in the
  control, force a post-day-280 freezing night (or run `PAIRED_ENVIRONMENTAL_LENSES` with a
  365-day horizon and a seeded frost), and measure NAV including the 65,000c repair and lost
  irrigation days. Publish repair cash, irrigation days lost and yield deltas, and regenerate
  the reference artifact.
- Add a winterisation mechanic scenario/band so the payoff is measured rather than inferred from
  constants, and consider a deadline tied to the freeze forecast (F3) so the lock overlaps the
  irrigation season.
