# Stage 12 - Profit, invariants and repeatability (domestic well)

**Verdict: technically partially functional; economically not verifiable** [source-verified + historical]. The entity can be bought, used, observed, winterised, burst, repaired and carried across a year boundary with structural invariants and one-writer postings. It cannot be shown profitable from source alone, no run was authorized, and two defects distort a second season: the expiry off-by-one and the watering-round reset lockout.

Persona record: seed `3`, ruleset `standard`, opening `home_place_40` (40 leased acres, `home_yard`, $100,000 cash), horizon 365 days / 1,460 ticks, second-season analysis by source reasoning. Runtime **not re-probed**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | pass | All stage tools are registered and admitted (some with stripped schemas, DW-03). |
| Reachable | partial | The right is affordable; irrigation delivery needs the pivot machine (DW-04); the free implicit right bypasses the purchase (DW-01). |
| Executed | partial | Acquisition, settlement, winterisation, burst and repair execute; queued irrigation without a pivot never dispatches. |
| Effective | partial | Soil water and yield respond; stage weight inflates water (DW-07); drought regime is not cut (DW-10). |
| Observable | pass | Stage 10 surface; no burst alert. |
| Settled | partial | Postings are single and balanced; NAV is flat per acre (DW-14); no sale outlet. |
| Repeatable | partial | Expiry, used-ML reset and burst stamps persist, but DW-05 can lock a right in a new year and DW-06 grants an extra season. |

## Season reconciliation (source arithmetic, no run)

One-year `domestic_well` right on 40 ac, no frost arm, winterised in time:

| Line | Cents | Note |
|---|---|---|
| Right purchase | -117,500 | `25x2,500 + 150x100 + 40x1,000` |
| Energy (up to 25 ML) | -831 | `25 x 1.8/0.65 x 12`, rounded |
| Winterisation | -6,000 | once per crop year |
| Frost protection (optional) | -18,000 each | per armed night |
| Burst repair (if skipped) | -65,000 | Night posts once, repair does not re-charge |
| NAV credit (holding) | +40,000 | `40 x 1,000` |
| NAV credit (forced) | +28,000 | 0.7 haircut |
| **Net before yield (holding)** | **-84,331** | about $843 |
| Break-even yield at 450c/bu | ~187 bu over 40 ac | ~4.7 bu/ac |

The pivot machine is the dominant capital item: `irrigation_pivot` costs 12,000,000 cents ($120,000), more than the 10,000,000-cent opening cash, is T2 qualification-gated, has a 28-day lead, and is the only machine in the catalog carrying `irrigate_run`. Financed over a decade its annual capital charge alone is on the order of 1.2M cents - roughly 2,700 bu of break-even - before the well is useful. The free legacy well needs none of this capital and delivers ~47.56 LPM (about 10.27 ML, or 63 mm over 40 ac, across a 150-day season), so for a 40-acre field with a modest deficit the paid right is economically dominated; the paid well's edge is peak flow (138 LPM, 154 mm on 40 ac from 25 ML) for larger deficits or larger fields.

The prompt's persona requires the agent to "buy or renew a right within 25 ML, check reliable flow under drought, pump by stage weight, pay the energy, winterise by day 280 and recover from a burst". Every step exists in source, but the pumping step additionally requires the pivot machine, and the free implicit right can satisfy the water side without a purchase.

## Invariants and durability (source-verified)

- `assertWater` (`state/invariants-sensing-marketing-water.ts`) runs in the tick hub: unique right and well ids, valid source type, non-negative acres/limit/used, `usedMl <= annualLimitMl + 1e-9`, optional valid year indices, positive well capacity, efficiency 0..1, energy non-negative, condition 0..100, paired test dates, bounded event history (400), real field ids, integer non-negative event cents.
- Not checked: right `expiresYearIndex >= priorityYear`, well `waterRightId` references a live right, `allocationMl`/`curtailmentPct` bounds here (the foundation invariants do bound them), `burstUntilDay`/`burstCostPosted` shape, or `energyCostCentsPerKwh` non-negativity.
- Durability: `facade.ts` snapshots with `structuredClone`, and all water fields are plain JSON values, so `burstUntilDay`, `burstCostPosted`, `winterisedYearIndex/Day`, `frostGuardOrdinal/SurvivalFactor`, `pivotUniformityPct`, `variableIrrigation` and `water.rights/wells` survive save/restore. No schema drops them.

## Second season (source-verified)

- **Expiry:** `expiresYearIndex` persists. Because every reader uses `< yearIndex` (DW-06), a right bought in year 0 with `years = 1` (`expiresYearIndex = 1`) still works and is still counted in NAV throughout year 1, and only fails in year 2. A `years = 10` purchase lasts 11 seasons.
- **Used ML:** resets lazily in `normalizeWater` when `lastIrrigationYearIndex !== yearIndex`. A `water_round` chore calls `recordWateringRound`, which stamps `lastIrrigationYearIndex/Day` without resetting (DW-05). After a year-0 exhaustion, a year-1 round therefore suppresses the reset for the whole year; even re-buying carries `usedMl` forward, so the field can be locked out until year 2.
- **Drought:** event state persists in `state.events`; a drought straddling the year boundary keeps cutting until it expires. A drought *regime* never cuts the well (DW-10).
- **Burst history:** `burstUntilDay` is an absolute ordinal, so it survives the year boundary; `repair_burst_pipe` clears it and the posted marker. The burst notice is once per field-year, so a second burst in the same year is suppressed even after a repair.

## Guard paths (source-verified)

| Path | Result |
|---|---|
| no right (field without pivot/home_yard and no purchase) | `NO_WATER_RIGHT`, no cash |
| no right on home_yard/irrigation_pivot | **free implicit right is created** (DW-01) |
| exceeded annual limit | `WATER_RIGHT_EXCEEDED`, no cash |
| well capacity | `WELL_CAPACITY_EXCEEDED` with `suggestedMm` and remedies |
| saturated soil | `SOIL_SATURATED`, no cash |
| active burst | `PIPE_BURST_ACTIVE` with `repair_burst_pipe`, no cash |

## Technical vs economic result

- **Technical support: partially functional.** Core water math, gates, hazard seam, observation and settlement are real and wired; provider-schema stripping (DW-03), the pivot-machine queue (DW-04), the cross-year reset lockout (DW-05) and the bypass (DW-01) keep it from "fully functional".
- **Economic result: not verifiable**, and unattractive from source arithmetic alone: a $1,175 right that marks at $400, a $120,000 delivery machine, a free 25 ML legacy alternative on the opening field, and energy of only ~$8/year. No fixed-seed 365-day run was authorized, so neither profitability nor loss is claimed.

## Findings

See [findings-and-fixes.md](findings-and-fixes.md) for all 20 findings, their fixes and regression scenarios.
