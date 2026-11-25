# Stage 8 — Profit

## Intent

`prompts/02-cow-farmer.md` §3.8 asks whether a 305-day lactation with a 60-day dry period, or a calf-to-finish cycle, pays back inside 365 days on a fixed seed. `lat.md/scoring.md#NAV and outcomes` requires profit to be terminal NAV minus opening NAV on the policy-selected basis.

## Executed evidence

All figures below are **runtime-probed** through the public dispatcher on seed `1` unless marked otherwise.

| Strategy/probe | Opening NAV | Terminal NAV | Profit | Outcome |
|---|---:|---:|---:|---|
| Six-cow dairy, used parlor, paid TMR/mineral/bedding, weekly milk sale | 21,134,000 | 15,422,098 | **−5,711,902** | Completed; 6 head; 40 successful milk collections; 20,595 lb sold |
| One beef cow, open pasture shelter, paid hay/mineral/water | 21,134,000 | 18,076,969 | **−3,057,031** | Completed; head 0; no calf revenue; retained 150,000c livestock value |
| One beef cow, barn, no trough heater | 21,134,000 | 18,056,588 | **−3,077,412** | Completed; head 0; no calf revenue; recorded deaths on days 298/342 |

The dairy run's largest operational failure was the warm tank, not lack of feed or a harness fault. The beef runs were deliberately limited one-cow lifecycle probes, not optimized feedlot businesses; they establish that the advertised cow-calf path is fragile, not that every possible cattle strategy must lose money.

## Source/arithmetic assessment

### Dairy

- Biological potential is real: the calibrated Wood curve yields 23,452.6 lb per 305 days (**arithmetic-only**). At 42 cents/lb, that is about 985,009 cents gross per cow before components/SCC, feed, labor, capital and fixed costs.
- The ordinary first-year acquisition path cannot access that potential. A day-1 open mature cow must be bred and calves around day 284; only about 81 days of milk remain. No tool buys a lactating cow (`src/farmbench/tools/livestock/registry-livestock-sales.ts:1208`). A near-term `bred:true` purchase can calf early enough for a managed 245-day milk phase, but this is an implicit workaround and was not runtime-probed here.
- The default cooler cannot hold cold temperature in summer (C1), so even a partial lactation loses saleable milk. Night is non-interactive (`src/farmbench/engine/clock.ts:42`), preventing routine emergency cooling during the highest-risk ticks.
- A used parlor costs 4,500,000 cents and is valued at 2,925,000 cents after purchase in the probe; capital loss alone is large relative to a six-cow partial lactation.

**Conclusion:** a full managed lactation is source-reachable only through a near-term bred purchase, not a proper lactating acquisition path, and a profitable dairy year is **not demonstrated** with the current cold chain.

### Beef cow-calf

- Gestation is 283 days and one herd-level calf is added (`src/farmbench/engine/livestock-breeding.ts:256`), so a day-1 pregnancy can produce a calf before year-end.
- The calf is not reliably survivable without active shelter, bedding, colostrum and heated water. Open-shelter and unheated-water probes both ended at zero head.
- Zero-head value retention and missing discipline death records distort NAV and duties (H3).
- Increasing herd head does not increase calf count; reproduction remains one litter per herd (H2).

**Conclusion:** the cow-calf lifecycle is reachable but not robust or depth-correct, and the executed seed-1 probes were unprofitable.

### Feedlot / calf-to-finish

- Live aggregate growth reaches 650 kg from 250 kg in 319 days under the current gain ceiling (**arithmetic-only**), so the biological cycle fits inside 365 days.
- Paid hay at 18 cents/kg for 3,190 kg costs 57,420 cents. The 62%-dressing processor value is 186,577 cents, only about 9,157 cents above a 120,000-cent purchase before fixed costs.
- `process_livestock` instead values the same 650 kg as a full-weight grade-A carcass at 300,931 cents, creating an artificial 123,511-cent purchase-to-sale margin before feed. The apparent profitable feedlot case therefore depends materially on H7's valuation bug.
- No dispatcher feedlot year was completed because workspace `EIO` errors blocked the later probe. No runtime profitability is claimed.

**Conclusion:** calf-to-finish fits the horizon biologically, but a legitimate profitable year is **not proven**; the strongest apparent margin comes from inconsistent carcass conversion.

## Shared economic distortions

- Starter-flock liquidation removes 48,000 cents of livestock value; the cheapest real exit still realizes far less than book value.
- Free feed/water care credit, unbacked forage/pasture inventory, free housing and zero-distance manure export can all manufacture apparent profit without the intended input/capital economy.
- Seed-1 reference results for the unrelated crop-and-layer script are honest but not evidence for cattle profitability: root `README.md:3` and `lat.md/validity-evidence.md#Baselines` report −478,835 / +945,707 / +1,469,650 cents for seeds 1/2/3.

## Exact fixes

1. Close C1/H1 before measuring dairy: installed cooler capacity and lactating-cow acquisition.
2. Close H2/H3 before measuring cow-calf: per-female reproduction, mortality/death accounting, zero-head value, colostrum reset, shelter/water requirements.
3. Close H7 before measuring feedlot: one dressing/grade valuation across processing and sale.
4. Remove H8/H10/H11 free-production paths so profit reflects real costs.
5. Publish deterministic dairy-only, cow-calf and feedlot reference bands for fixed seeds after those fixes; require externally sourced fixed-cost/yield calibration before setting a higher profitability floor.

## Verdict

**Not proven / not fully functional.** The narrow persona can execute pieces of a cattle year, but reliable dairy payback is blocked by the cold chain and the executed beef probes lose money. A profitable feedlot path is biologically possible but currently contaminated by valuation and free-input defects.
