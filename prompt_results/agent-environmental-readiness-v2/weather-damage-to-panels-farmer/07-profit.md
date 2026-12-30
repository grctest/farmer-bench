# 07 — Profit

## Scope

Does a fixed-seed 365-day year make extremes consequential and repair
worthwhile, or are panels invulnerable?

## What the docs promise

`README.md` scores a full 365-day year on net asset value. `lat.md/weather.md`
and `lat.md/events-markets.md` say extremes are calibrated to realistic return
intervals and that structural damage, repair and insurance paths exist.

## Source evidence (`source-verified`)

- `repair_structure` (`tools/registry/machinery-repair.ts`, order 46.5) requires
  a completed `construct` work order bound to the structure
  (`structure.constructReady === true`, `structure.lastConstructWorkOrderId`,
  `lastConstructMachineId`) and a machine with the `construct` capability; it
  gains at most `STRUCTURE_REPAIR_MAX_CONDITION_GAIN_PCT = 25` per call and
  charges `assetFullConditionValueCents(structure) * gain/100`.
- `construct` orders are started with `start_work_order
  { operation: 'construct', structureId }` and completed by a loader
  (`CONSTRUCT_CONDITION_GAIN_PCT = 10` per job); the starting fleet
  (`src/farmbench/catalog/data/equipment.json#starting_fleet`) has **no**
  `construct`-capable machine. The cheapest is `skid_loader` at 3,000,000 cents.
- `repair_infrastructure_asset` needs no construct order (direct repair at
  `repairCostCents`).
- Energy revenue: `settleEnergyContracts` pays the contracted share plus export
  with a 40 % contracted floor, so a failed installation still earns a floor.

## Runtime probe (`runtime-probed`)

- Seed `1` passive events (no agronomy): one `storm` → all six structures −40 %.
- Seed `2` passive events: `derecho`, `storm ×2`, `blizzard` → every structure
  reaches condition 0; NAV `22,137,700 → 10,283,200`; the later blizzard's
  write-down is `0c` because the condition is already 0.
- Seed `8`: `wind ×2`, `hail` → structures at 0.
- `repair_structure` cost is exactly the NAV change (`basis × gain/100`), so a
  repair is NAV-neutral if the agent can run the construct work order; it only
  pays for restored service (energy capacity factor, barn/shed utilisation,
  flood/generator capability).

## Status

- Evidence class: `source-verified` + `runtime-probed`.
- Outcome: **Extremes are consequential; panels are not invulnerable; repair is
  constrained.**

## Assessment

- A fixed-seed year is not safe: depending on the seed, 0-4 storm-family events
  land, and the default 40 % hit per high-severity event can zero every structure
  inside one season (seed 2/8/10/12).
- The edge is real: energy revenue and NAV both fall after hail/short storms,
  but the 40 % contracted floor and the near-zero cost of doing nothing make the
  repair decision weak until structures fail (≤20 condition).
- Repair is gated by two preconditions the starting farm cannot satisfy
  (no construct-capable machine; no construct work order). The agent must first
  buy a skid loader (3 M cents) and run a multi-day work order per 10-point gain
  before `repair_structure` will act.

## Gaps and fixes

1. **Make repair reachable on day one.** Either allow `repair_structure` without
   a preceding construct order for a storm-damaged structure (charge the
   equivalent cost and gate on a service-capable crew), or include a
   construct-capable loader in the starting fleet, or add a `construct_repair`
   operation that does not require the ownership path.
2. **Publish the repair path in the notice.** `STRUCTURE_STORM_DAMAGE` says "use
   repair_structure or repair_infrastructure_asset" without naming
   `start_work_order`/`activate_work_order`; that empty UX is the actual dead end.
3. **Add storm/hail hardening.** There is no way to harden a panel or structure
   against hail, so the "structural resilience tech tree" is repair-only.
4. **Cap the per-season aggregate.** Four events × 40 % on every structure makes a
   single bad seed unsalvageable; gate by `stormDamagePct` headroom or scale
   damage to the existing condition (e.g. only 40 % of the remaining condition)
   after the swath fix.

