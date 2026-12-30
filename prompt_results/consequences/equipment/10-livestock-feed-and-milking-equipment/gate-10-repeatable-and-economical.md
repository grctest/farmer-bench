# Gate 10 — Repeatable and economical

## Scope

A second lactation/season must reach a terminal state without harness faults;
guard paths must fail safely and support cost must be separate from economic
viability.

## Second season / second lactation

Evidence class: **source-verified**.

- **Lactation clock**: `HerdState.lactationDay` increments nightly; `dairyDryOffDue`
  closes the lactation at the calibrated 245-day dry-off (`shouldDryOff`), and
  `productUnitsPerHead` returns 0 when dry. A new calving resets
  `lactationDay=0`, `scc=80`, `mastitis=0`, `missedMilkings=0`
  (`livestock-tick.ts` calving branch). The cycle is repeatable.
- **Year rollover**: no reset of condition/hours/service debt/health/SCC/
  contamination/temperature/feed-hazard/withdrawal (Gate 5). `fedTMRUntil`
  compares year/day so an old top-dress expires naturally.
- **Lay-up**: `layUpYearIndex` is year-scoped; `machineLaidUpForYear` uses
  `=== yearIndex`, so a laid-up machine is usable in the next crop year
  (and `layUpThroughYearIndex` keeps storage cover). No phantom next-season
  slot is created.
- **Harness guards**: `buy_machine` rejects `LEAD_TIME_EXCEEDS_HORIZON` if the
  lead crosses day 365 — a new order near the end of the year fails safely
  rather than silently vanishing. Duplicate equipment/order replay is
  idempotent. `schedule_maintenance` refuses when not due
  (`SERVICE_NOT_DUE`) and says when a parlor should be used instead.
- **Terminal states**: herd can dry off, be culled, or sell; milk can be sold,
  refused, or dumped; machine can be repaired, laid up, or sold (except the
  bound tank/parlor resale gap, F-04).

## Fail-safe paths

| Guard | Behaviour | Source |
|---|---|---|
| Tank bound but missing/grounded/undelivered/laidUp | collect `COOLER_UNAVAILABLE`; `bind_tank` `COOLER_UNAVAILABLE` | `bulkTankServiceable` |
| Tank occupied > capacity | collect `TANK_FULL` | `bulkTankOccupancyLitres` |
| Parlor full/busy | `PARLOR_OVER_CAPACITY` / `PARLOR_BUSY` | collect |
| Mixer overdue/grounded/laid-up/out-of-service | `NO_CAPABLE_EQUIPMENT` with correct enabling tool | `mix_tmr` |
| Mixer fuel below reserve | `FUEL_RESERVE_LOW` | `mix_tmr` |
| TMR frozen/soaked/untrafficable pad | `FEED_FROZEN` / `FEED_SOAKED` / `PAD_UNTRAFFICABLE` unless forced | `mix_tmr` |
| Ration missing components | `RATION_INCOMPLETE` unless `allowIncompleteRation` / `rationPolicy` | feed |
| Moldy / copper hazard | `FEED_HAZARD_REFUSED` unless `allowHazard` | feed |
| Milk hold / positive screen | `MILK_HOLD` / `ANTIBIOTIC_SCREEN_POSITIVE` | collect / sale |
| SCC / warm tank / full dump | `SCC_DUMPED` / `COOLER_FAILURE` | collect / sale / Night |
| No cash for service/CIP/cooler | deferred notice, no partial state mutation | Night / `manage_dairy` |
| Lay-up without shed space | `NO_COVERED_SHED` notice; nothing laid up | `applyMachineLayUp` |
| Cold start / freeze | `MACHINE_COLD_EXPOSURE` notice; bounded condition loss | `applyMachineColdExposure` |
| Feed after mycotoxin | `productUnits` zeroed on dairy; no saleable lot | feed |

## Economics (source-derived, not runtime-probed)

| Item | Cost |
|---|---|
| Opening cash | 10,000,000c (`STARTING_CASH_CENTS`) |
| Six dairy cows (minimum) | 6 × 200,000c = 1,200,000c |
| New mixer + parlor + tank | 3,500,000 + 9,000,000 + 2,200,000 = 14,700,000c |
| Used mixer + parlor + tank | 1,800,000 + 4,500,000 + 1,100,000 = 7,400,000c |
| Lease (monthly) | 78,000 + 200,000 + 50,000 = 328,000c |
| Cooler service | 4,500c per call (no once-key) |
| Emergency cool-down | 900c per call (no once-key) |
| CIP | 600c per point (reduces to 75% residual) |
| Mastitis treatment | `VET_VISIT_FEE_CENTS` (see `calibrated-livestock.ts`/vet constant) |
| Machine service | dealer quote for full-condition heal |
| Auction resale | 3% commission + 15,000c transport |
| Milk disposal on refusal | 2,500c |

The dairy chain is **capital-constrained at the opening**: buying the minimum
herd and all three assets new (15,900,000c) exceeds opening cash; all used
(8,600,000c) still exceeds cash once feed/working capital is included. The
public chain is reachable only with financing (`borrow_operating_line` / lender
tools) or leasing. This is an **economic result**, not a technical blocker: the
tools and consequences exist.

A recurring support cost exists (cooler service, calibration, service, CIP,
feed, mastitis treatment, replacement), and the high capital cost is not
subsidised. Whether the dairy enterprise is economically viable in a 365-day
run is **not verifiable** without a runtime probe.

## Repeatability caveats

- A second lactation relies on a calving path; without breeding/calving the dry
  herd stops producing and there is no automatic re-lactation. This is
  documented behaviour, not a harness fault.
- `registerHerdIncident` suppresses a new incident while a live one exists; a
  second season with unresolved incident still carries the first.
- Tank and parlor resale remain blocked after use (F-04), so asset replacement
  in a second season cannot sell the old bound units through `sell_machine`.

## Status

- Evidence class: **source-verified**; no runtime probe.
- Outcome: **Partially functional** — lifecycle, rollover, guards and
  failure-safe behaviour are repeatable; capital needs financing and the
  bound-asset resale loop is closed off.
