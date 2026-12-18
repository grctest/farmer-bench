# Stage 5 - Settlement

- Status: **works mechanically**, but it is a manual last-day call with no
  proration and no deadline.
- Docs: `lat.md/enterprise-economics.md` (Final energy settlement guards,
  Energy lifecycle), `lat.md/finance.md` (Ledger, Night settlement).
- Seed: `1`. Probes: day-365 settlement; install day 1 versus day 365;
  `weatherSeed` `'1'` versus `'2'`; zero-resource floor.

## What works

- `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts` posts
  real cash: per due site it debits `cash` and credits `other_income` behind
  `energySettlementOnceKey(site, yearIndex)` (lines 990-1013), and it stamps
  `lastSettledYearIndex` so a replay returns `ALREADY_SETTLED`.
- Revenue depends on generation: `kwhGenerated = round(resourceKwh * conditionFactor)`,
  `exportKwh = round(kwhGenerated * 0.5)`, `contractedKwh = kwhGenerated - exportKwh`,
  and `revenueCents = max(floor, contractedKwh * buyCentsPerKwh)` (lines 947-985).
  Probe: 17,497 kWh generated, 8,748 contracted, 8,749 export, 69,984c revenue.
- Export is paid only by the separate meter tool: probe `sell_power_export`
  paid 69,992c and zeroed `power.exportMeterKwh`; `settle_power_export` is the
  same engine behind a shared once key
  (`src/farmbench/engine/power-system.ts#settlePowerExport`, lines 632-757).
- The contracted floor is real: `solarMjSeasonTotal: 0` still paid 24,000c.
- Before the due day the tool refuses with `NOT_DUE`, publishing
  `settlementDueDay: 365` (probe-independent code, lines 920-932).

## What is broken or missing

1. **No automatic settlement and no deadline.** The only caller is
   `src/farmbench/tools/registry/diversification.ts#settle_energy_contracts`.
   There is no Night pass, no `DeadlineObservation`, no notice and no alert for
   the one day a year the money exists. If the agent does not call it on day 365
   (morning/afternoon/evening) the season ends with zero energy revenue, while
   the decommission liability stays booked.
2. **No proration by installation day.** `energySeasonSolarMjTotal(ENERGY_SETTLEMENT_DAYS)`
   always sums days 1..365 (`diversification.ts` lines 267-283), and
   `settleEnergyContracts` never reads `site.installedDay`. Probe: installing on
   day 1 and installing on day 365 produced the identical `revenueCents: 69984`.
   A site converted on the last day is paid a full season of resource it never
   experienced. (The remaining defect from the Dec 16 run.)
3. **The export half is a second manual call, and can be stranded.** On day
   365 the agent must also call `sell_power_export`; `settlePowerExport` refuses
   with `GRID_DOWN` during an outage (lines 654-669) and the season then ends
   with the meter unpaid. `power.exportMeterKwh` is not priced in NAV.
4. **No settlement breakdown per site.** The tool data reports only farm totals
   plus the first site's `conditionFactor` (line 1076); it does not say which
   site hit the floor or how much of the payment was the guarantee.
5. **The day gate is day-of-year, not elapsed time.** A site installed in year 0
   day 365 can settle in year 1 day 365 for a full year, but a site installed in
   year 1 day 10 can settle on day 365 of year 1 after 355 days. The rule is
   "calendar day 365", not "one year of operation".

## Fix

- Prorate generation by `(365 - installedDay + 1) / 365` (and average wind over
  elapsed days), or refuse settlement until the site has operated for 365 days.
- Add a day-365 deadline/notice (or a Night settlement pass) with
  `enablingTool: 'settle_energy_contracts'`, mirroring the deadline wall used by
  other obligations.
- Settle the export meter in the same transaction as the contract settlement,
  or surface a persistent `EXPORT_UNSETTLED` alert with the meter value.
- Include per-site `{siteId, kwhGenerated, floorBinding, revenueCents}` in the
  result data.
