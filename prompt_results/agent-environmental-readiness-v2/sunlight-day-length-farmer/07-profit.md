# 07 — Profit

## Scope

Does a fixed-seed 365-day year reward synchronising sensitive stages with light and thermal time through yield, or is day length cosmetic?

## Result of the fixed-seed probe (`runtime-probed`, seed `1`)

| Step | Observed |
|---|---|
| Day 1 orientation | `get_observation`: `dayLengthHours 8.996`, `capacity.daylightHours 10.995`, `solarMjToday 8.9`, `latitudeDeg 42.03`; `get_climate.regime = null` |
| Financing | `borrow_operating_line 5,000,000` OK; cash 15,000,000 |
| Reach optimal sowing date | day 185 (Sep 1), cash 10,679,948 |
| Order seed | `order_input seed-winter_wheat` → `PARTIAL_FILL` 10,179,948 seeds for 9,161,953 cents (target rate for the 20-acre zone is 27,000,000) |
| Day 186 | delivery; cash 1,486,440 |
| Machines | all 10 machines still `laidUp` from the year-0 winter lay-up; 10 × `unlay_machine` OK; `configure_machine` OK |
| Plant attempts | day 186 `SMOKE_RESTRICTED`; day 187 `LIGHTNING_WINDOW`; day 188 `OK` → `WO-001` active, 20 acres, `Z-01` |
| Stand at day 189 (Sep 5) | `planted`, `gdd 0.00`, `vernalizationHours 4` |
| Stand at day 190 (Sep 6) | `emergence`, `gdd 0.10`, `vh 7` |
| Stand at day 210 (Sep 26) | `emergence`, `gdd 25.44`, `vh 79` |
| Stand at day 223 (Oct 9) | `emergence`, `gdd 58.42`, `vh 126`, `cumulativeQuality 0.917` |
| Day 223 | **farm bankrupt** (`bankruptcyReason: 'insolvent'` after `insolventDays ≥ 3`); clock freezes; `HARVEST_ATTEMPT = BANKRUPT`; `navBasis = forced`, `cashCents 128,266` |
| Mature day | never (`null`) |

The probe could not even reach day 365: the light-paced planting consumed 9.16M of the 15M available cents and produced no revenue, so the farm was declared insolvent on Oct 9 (day 223). The stand was still in `emergence` with 58 GDD and 126/600 chilling hours at that point.

## What this means for the light-paced farmer

- **The light signal is not monetisable in a 365-day scored year.** The only `long_day` crop (`winter_wheat`) has `harvest.year_offset = 1` (July of year 1, absolute day 492–507) and a 1,650 GDD target that cannot be filled from the Sep 1–Oct 5 planting window before day 365 (max ≈ 1,404 GDD even with full chilling). `harvestWindowBlock` says so in plain words: `reason: 'year-offset harvest is unreachable in a 365-day run'`. Carrying the crop into year 2 is impossible in the scored run.
- **Chilling accrues too slowly to gate anything in-year.** `nightChillHoursForSoilTemp` gives only 3.6 h/night while soil is above 7 °C; the probe accrued 126 h in 34 nights (≈3.7 h/night). The 600 h requirement would not be satisfied until roughly day 355 — and by then the GDD is nowhere near the 825-GDD flowering threshold that the gate is supposed to hold.
- **Spending on the light-paced crop is lethal.** The seed bill alone (9.16M cents) is ~61 % of cash + line; with no in-year revenue the farm fails the §insolvency test on day 223.
- **Day-neutral crops (corn, soybean, …) are light-blind.** They respond to thermal time (`gddForDay`) but never to photoperiod (`photoperiodResponseClassForStand` = `day_neutral`) and never to solar (`solar: undefined` for non-`long_day`). A farmer who "synchronises with light" has nothing to synchronise for a harvestable crop.

**Verdict for this stage:** day length is **cosmetic for profit** in the current 365-day benchmark. The mechanical plumbing exists, but no legal management makes light-paced development pay, and the best light-paced strategy in the probe is outright bankruptcy.

## Minimum changes that would make profit possible

1. Fix [findings-and-fixes.md](findings-and-fixes.md) F-01 (in-year maturity/harvest for a light-sensitive crop) — without it no light-paced profit exists.
2. Fix F-02 (day-length/solar seasonal phase) so the light response is coherent with the calendar and with temperature.
3. Fix F-03/F-04 so the light signal reaches zoned and day-neutral stands (and the agent's actual planting path).
4. Fix F-07 so a fall-sown light-paced enterprise does not consume the whole working capital before winter.
