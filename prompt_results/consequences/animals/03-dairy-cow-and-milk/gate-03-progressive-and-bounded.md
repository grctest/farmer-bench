# Gate 3 - Progressive and bounded

Prompt `03-dairy-cow-and-milk` | Evidence: **source-verified**; no runtime probe.

Every dairy quantity accrues under a published clamp and settles in integer units/cents.

## Trace tuple

- **Public tool/action and schema**: repeated `collect` skips, `manage_dairy` cooler actions,
  `run_herd_diagnostic kind=scc`, `sell_product product=milk`, Night tick.
- **Registration/availability predicate**: as gate 1.
- **Handler**: `collectLivestock`, `manage_dairy` inline handler, `runHealthDiagnostic`,
  `sellLivestockProduct`.
- **Engine mutation**: `advanceHerdForTick` / `productUnitsPerHead` / `finalizeHerdTick`.
- **Scheduler/Night caller**: `createLivestockSystem`.
- **Persisted state**: `missedMilkings`, `scc`, `mastitis`, `tankTempC`, `lactationDay`,
  `productUnits`, milk lot `quantity`/`valueCents`/`netPriceMultiplier`.
- **Observation/alert**: `dumpShare`, warm-tank alert, `parlourCrew.milkingsMissed`.
- **Recovery action**: milk on cadence, treat, service cooler.
- **Buyer/disposal gate**: `milkOutletBlock` / `tankDumpShare` at sale.
- **Ledger/NAV settlement**: integer cents at collect, sale and dump.
- **Exact source symbol**: `missedMilkingFactor`, `mastitisRiskFromMissedMilking`,
  `mastitisSccUplift`, `nextTankTempC`, `tankDumpShare`, `milkSpoilageShare`,
  `milkSettlementMultiplier`, `dairyDryOffDue`.
- **Evidence class**: source-verified.

## Derived progression

**Missed milkings.** `missedMilkingFactor(n) = max(0, 1 - 0.15n)` with `n` clamped to `3` in
the tick, so the factors are `1 / 0.85 / 0.70 / 0.55`. The factor multiplies that Night's milk
increment only (`productUnitsPerHead`). `missedMilkings` is recomputed from the day's sessions
(`milkings - sessionsDone`) and reset on a successful collect; there is no multi-day carry of
the penalty. The lost increment is not repaid by a later double session because daily yield is
`dailyMilkKg(...)` and never multiplied by sessions actually milked.

**SCC and mastitis.** Each missed session adds `40` (x1.5 when health <= 50) thousand cells/mL;
each new clinical case adds `300`; the helper cap is `MASTITIS_RISK_SCC_UPLIFT_CAP = 600`.
At Night, `scc = max(80, round(scc * (mastitis > 0 ? 1 : 0.75)))`, so SCC decays 25%/day only
when there are zero cases, and never below 80. With a case present SCC does not decay until
`treat_mastitis` or dry-off. Yield carries `max(0.4, 1 - 0.2 * mastitis)`.

**Components and discount.** `deriveMilkComponents` clamps fat to `[2.5, 5.5]` and protein to
`[2.4, 4.2]`; `milkSettlementMultiplier` clamps the component multiplier to `[0.7, 1.25]` and
the SCC discount to `[0, 1.25]`, with rejection at `>= 750k cells/mL` or a positive antibiotic
screen. `MILK_SCC_THRESHOLDS` are `200/250/400` (thousands/mL).

**Tank physics.** Per tick: `passive = min(4, max(0, (ambient - temp) * 0.12))`,
`failure = 3` when the event is active, `removal = cooler capacity` (default `1.5`, serviced up
to `5`), `next = min(ambient, max(3, temp + passive + failure - removal))`, rounded to `0.1`.
At `30 C` ambient an unserviced cooler gains `1.74 C/tick` (about `7 C/day`); `4` ticks take the
tank from `3 C` to the `9 C` full-dump threshold. A serviced cooler at `3.24 C/tick` holds `3 C`.

**Dump share.** `0` at `<= 4 C`, `(T - 4) / 5` in `(4, 9)`, `1` at `>= 9 C`, rounded to three
decimals. At Night, `productUnitsPerHead` is zero while the share is 1, and `finalizeHerdTick`
zeroes held units and posts the loss. Below 1, held units are kept but future increments scale
by `(1 - share)` and the sale multiplies revenue by `(1 - share)`.

**Spoilage.** `warmth = min(1, (T - 4) / 5)`; `share = min(1, warmth * hoursUncollected / 12)`,
rounded to three decimals; zero at `T <= 4 C` or no hours.

**Dry-off.** `dairyDryOffDue(day) = day >= 305 - 60 = 245`. An open cow at day 245 is pinned to
`245` by `advanceHerdGestation` and milks nothing until calving; `dryOffEconomics` requires
`daysInMilk >= 200`; `shouldDryOff` uses the same `245` threshold.

## Verdict

Progressive and bounded for SCC, mastitis, tank temperature, dump share and spoilage: every
value has a clamp and settles in integer cents/units. The one weakness is that the
missed-session penalty does not compound across days (it is recomputed daily), so "repeated
skipping" is a sequence of same-day losses rather than an escalating state. Bounds are
source-verified; no simulated trajectory was executed.

Result: **PASS** (bounded; cross-day compounding absent).
