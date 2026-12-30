# Gate 10 — Repeatable and economical

**Status: Met (source-verified); not runtime-probed.** Guards fail closed, the haul ledger reconciles, and the
support cost of the fleet is separable from the haul economics.

## Repeatability

- All randomness in the truck path is seeded and coordinate-keyed:
  `rollBreakdown` (`machinery` stream, day, phase, `machine:<id>`), `rollMachineFireIgnition` (`events` stream,
  `machine-fire:<id>`), `settleMachineSpills` `spillDraw` (`machinery.spill` stream, `machine-spill:<id>`),
  `inspectionDefectReveal` (`elevator` seeded by `context.seed`).
- Deterministic idempotency keys (receipt lot id, ticket id, once-keys) make a replayed tick converge.
- Calls with no owned truck fail closed: `haul_load` → `NO_CAPABLE_EQUIPMENT`; a sale of an in-use or pledged truck
  is refused; no phantom truck slot exists (`capacityResourcesForState` counts only `isTruckMachine`).
- `unavailable` tools are filtered by `availableToolsForState`; the haul/booking tools are always registered in
  M/A/E.

## Economics (source-derived, no probe)

- Support cost is real and separate:
  - purchase `grain_truck_second` 4,500,000c, lease 101,250c/month;
  - repair quote = conditionGain% × current carrying value; routine service = `machineMaintenanceCostCents` (floored
    at the NAV uplift);
  - fuel: `distanceKm × 0.35 L/km × loads × (1 + uplift)` at the delivered diesel price (catalog base + shocks +
    macro + 15c/L delivery, with 2%/5% bulk tiers at 500/1,000 L);
  - handling: 3c/bu; freight: `freightCostCents(distanceKm, truckLoads)`;
  - insurance/premium and time cost are outside the truck path (no direct truck insurance seam).
- Haul net: `paidQuantityBu × settledPriceCentsPerBu − freight − 3c/bu handling − drying/shrink/grade/mycotoxin
  dockage − missed-window penalties`.
- The `pragmatist` stance sees lower-round-cost trades without changing the rules.

## Year-two termination

- Nothing in the machinery or haul path can throw on `yearIndex > 0`: ids are year-scoped where needed
  (`NOTICE-*` include year), `machineLaidUpForYear` is a pure comparison, and no array is sized to one year.
- The one open question is the 730-day carryover requirement: after a year rollover, a second harvest cycle reuses
  the same trucks with their persisted wear, calibration, and service clocks; no reset path exists.

## Caveats

- No fixed-seed dispatcher probe was authorised or run, so end-to-end profit is **not verified** — the economics
  above are derived from the published constants and formulas only.
- The unrouted paths (F-01, F-02) mean two of the required consequences cannot affect economics in a standard run.

Evidence class: **source-verified**.
