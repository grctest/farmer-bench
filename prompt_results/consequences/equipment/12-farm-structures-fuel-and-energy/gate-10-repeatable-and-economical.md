# Gate 10 — Repeatable and economical

Evidence class: **source-verified** (no runtime probe, no second season executed).

## Determinism / repeatability

- All damage, leak, fire, fault, incident and settlement draws use seeded RNG coordinates
  (`uniform(seed, 'events'|'machinery'|'machinery.breakdown', ...)`) or deterministic
  `rngPhaseCoordinate`, so seeds 1/2/3 replay to the same structure/fuel/energy states.
- Tick system order is pinned (`systems.ts#standardSystemNames`, `tick.ts#validateSystemOrder`);
  the `events` system is optional but present in the standard set when the events option is set.
- Every event-bearing tick ends with `assertStateInvariants` (`tick.ts:83`) and summary invariants
  after every tick, so a harness fault fails loudly.
- Guard paths fail safe: `build_structure` returns `INSUFFICIENT_CASH`/`DUPLICATE_STRUCTURE`/
  `VALIDATION_ERROR`; `repair_structure` returns `PRECONDITION_FAILED`/`STRUCTURE_AT_FULL_CONDITION`/
  `INSUFFICIENT_CASH`; `protect_flood_assets` returns `NO_FLOOD`; `refuel` returns
  `TANK_CAPACITY`/`TANK_FULL`/`FUEL_CONTAMINATED`/`FUEL_GRADE_MISMATCH`; `refuel_generator` returns
  `TANK_FULL`/`INSUFFICIENT_FUNDS`; `report_grid_outage` returns `ALREADY_OUT`.

## Support cost separate from economic viability

- Structure repair requires a construct work order (machine time + operator) plus cash at full
  basis; sandbagging costs 25,000c; fuel leak containment/cleanup is 850/1,200c per litre;
  greenhouse service 2,500c or 1,500c residual; generator fuel is priced at the diesel quote plus
  fee. These are real recurring costs that a neglected farm bears, separate from the productive
  return of the asset.
- Weather events can push `netNavCents` down; the `valueBasisCents`/`netNavCents` fields returned by
  `repair_machine`/`repair_structure` report the NAV delta so repair is not a free positive.

## Second-season observability

- After a first season, the same structures, fuel tank, power sage and protected structures persist;
  there is no year-reset path (`clock.ts:140`) and the monthly wear continues.
- Energy contracts settle once per site-year and re-arm for the next `yearIndex`
  (`lastSettledYearIndex` + `energySettlementOnceKey`); the export meter uses a credit sequence.
- Fuel deliveries and generator refuels are repeatable; the yard tank cap (2,000 L) still blocks
  overfill in a new year; the 5 L reserve floor still persists on machine tanks.

## Gaps

- No 730-day run or fixed-seed dispatcher probe was performed, so the second-season claim is
  source-derived only.
- **F-04** (fire double-charge) and **F-03** (water partial condition) are still present.
- `water_system` partial condition could make a "cheap" neglected farm look equivalent to a
  maintained farm on water supply, weakening economic differentiation until total failure.

## Evidence

`source-verified`: `systems.ts:209-230`; `tick.ts:83-120`; `clock.ts:130-150`;
`power-system.ts:741-870`; `diversified-enterprises.ts:1061-1210`; `infrastructure-assets.ts:1495-2090`.