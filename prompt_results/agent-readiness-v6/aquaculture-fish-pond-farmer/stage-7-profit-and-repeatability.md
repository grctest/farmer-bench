# Stage 7 - Profit and repeatability

**Run identity:** seed `1` · realism_v1 · standard opening · 365 days · source-only.
**Stage verdict:** Not verifiable (source-only). Technical loop cannot complete because of AQ6-01; economics are thin-to-negative at the survival floor and the cold-start capital is not reachable from opening cash plus the line.

## Persona path

1. Buy the opening parcel out (7,200,000 + 2% closing), or buy a catalog parcel.
2. Fund and build a pond (400,000 cents/acre).
3. Stock at or below `floor(acres × 500)` fingerlings at 300 cents each.
4. Care on a ≤3-day cadence through 120 growth nights, aerating/treating when notices fire, repairing condition.
5. Book and activate a harvest order, harvest into a fish lot, sell at the provisional price.
6. Restock after harvest and run a second cycle inside the 60..330 window.

Steps 5-6 are blocked in the public surface (AQ6-01), and step 6's season gate is also bypassable because of AQ6-08.

## Evidence matrix

| Gate | Public tool / action | Registration and availability | Handler → engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Settled | pond capital | `build_fish_pond` | 16,000,000-cent debit at 40 acres | none | structure resale = capital | status | `equipment` debit / `cash` credit | as stage 2 | source-verified |
| Settled | stocking | `stock_fish_pond` | 300 cents/fingerling | none | fingerlings persisted | status | `livestock` debit / `cash` credit | as stage 3 | source-verified |
| Settled | care/visits | `manage_fish_pond` | 500/800/1,200 cents and repairs 400/point | Night reads stamps | health/ration/condition | notices | expense account / `cash` credit | as stage 3 | source-verified |
| Settled | mortality | Night pass | 5 cents/death | aquaculture system | survivors integer | `POND_MORTALITY` | `losses` / `cash` | `animal-enterprises.ts:1017-1031` | source-verified |
| Settled | harvest | `harvest_fish_pond` | no ledger entry; fish lot value = lb × price × grade | none | lot appended; pond partly cleared | status | inventory NAV | `animal-enterprises.ts:1350-1448` | source-verified |
| Settled | sale | `sell_fish` | cash revenue | none | lot consumed | none | `cash` debit / `livestock_sales` credit | `animal-enterprises.ts:1633-1654` | source-verified |
| NAV (holding) | structure + lot | scoring | structures bucket at full basis plus one condition write-down; inventory at lot value | none | pond structure and fish lot both included | `get_nav_breakdown` / `detailedNavSync` | holding total | `scoring.ts:431-478,766-796`; `state/nav.ts:33-40,84-86` | source-verified |
| NAV (forced) | structure + lot | scoring | same with `FORCED_LIQUIDATION_HAIRCUTS` (inventory 0.85, structures haircut) | none | same assets, lower mark | `navFor(state,'forced')` | forced total | `scoring.ts:1025-1055,1245-1247` | source-verified |
| Repeatable | restock after harvest | `stock_fish_pond` | `pondActionInSeason` reads the **retained** `stockedYearIndex`; if it is an earlier year and `day < 60`, stocking is admitted | none | harvest did not clear the stamps (`animal-enterprises.ts:1389-1412`) | none | new stocking debit | `animal-enterprises.ts:431-441,1215-1221` | source-verified |
| Repeatable | second cycle | as above | growth can run a second 120 nights if restocked by ~day 210 | Night | two cycles fit in 271 days | notices | n/a | `lifecycle-chains.ts:318-357`; `animal-enterprises.ts:923-933` | source-verified |

## Cycle economics at 40 acres (source-verified constants)

Max stocking = 40 × 500 = 20,000 fingerlings.

| Line | Cents |
|---|---|
| Stocking (20,000 × 300) | -6,000,000 |
| Care (500/visit, ~40 visits over 120 days) | -20,000 |
| Mortality disposal (5/death; e.g. 10,000 deaths at 50% mortality) | -50,000 |
| Revenue at 50% survival, B grade (10,000 × 1.5 lb × 500) | +7,500,000 |
| Revenue at 50% survival, A grade | +8,250,000 |
| Revenue at 50% survival, C grade | +6,375,000 |
| Operating net, B (before structure wear) | ~+1,430,000 |
| Operating net, C | ~+305,000 |
| Structure wear over 120 Nights (≥2 points/night) | condition to 0 = -16,000,000 NAV |
| Repair to 100 at 400/point | -40,000 |

At the 40% survival floor a B-grade cycle recovers exactly the stocking cost (20,000 × 1.5 × 0.4 × 500 = 6,000,000) before care and wear; a C-grade cycle recovers only 5,100,000. Grade A adds 600,000. So the operating margin is thin and grade-sensitive, while the pond capital (16,000,000) is an asset that is NAV-neutral at build but consumes liquidity. The wear/repair gap (AQ6-04) is what keeps the NAV from collapsing: without it a single cycle destroys the structure's whole basis.

## Committed-artifact evidence

- `docs/reference/scripted-year-baseline.json` (ruleset `standard`, 365 days, seed 1): opening NAV 35,110,638 cents, terminal 12,064,668 on seed 1 (12/2/3 all unprofitable, `harvestedCropLots: 0`). This is a generic passive-year artifact, not the fish persona.
- The baseline has **no fish mechanic scenario**: its `mechanicScenarios` cover pulse grain sale, limit fill, futures/options, grade/moisture, specialty IP, certification/welfare, livestock cull, machinery auction, structure/land sale, energy/biogas/ecosystem, custom hire and forage byproduct. There is no committed pond anchor.
- `tests/unit/entity-readiness/animals-fish-pond.test.ts:164-181` asserts a positive NAV margin for a carefully managed grade-A year, but it builds a 1-acre pond on the 40-acre opening field (refused today) and forces the harvest order active. It is a dated unit artifact, not a 365-day persona result.

## Findings in this stage

- **AQ6-01 (Critical)** - no complete cycle.
- **AQ6-08 (Medium)** - off-season restock admission.
- **AQ6-09 (Medium)** - stocking cost stranded; growing fish carry no NAV.
- **AQ6-03 / AQ6-04 (High)** - the capital seams dominate the NAV outcome.
- **AQ6-02 (High)** - a scheduler-completed fish order spends resources without producing the lot.

## What is not proved

Persona profitability on any seed. A fixed-seed 365-day dispatcher run was not authorised, and no committed fish-cycle artifact exists. The arithmetic above is a bound from published constants, not an observed outcome.
