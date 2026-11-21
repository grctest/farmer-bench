# Tile-Drainage Farmer: Scenario-Readiness Audit (v3)

Fresh audit of FarmBench for a single narrow strategy: a wet-field drainer whose edge is
trafficability — installing tile, setting controlled-drainage outlets, repairing blowouts, and
keeping ditches/waterways open so waterlogged fields work sooner.

## Scope

- **In scope:** whether the drainage tech tree is *exposed*, *reachable*, and *functional*
  (real state mutation + settlement) across all seven stages of the operational loop, driven
  through the public dispatcher over a fixed-seed 365-day season.
- **Out of scope:** irrigation scheduling, fertility, pest control, marketing, livestock,
  household/succession life simulation — except where a drainage decision directly changes them.
- **Persona does not** irrigate, trade, or run livestock. Drainage is the whole edge.

## Method

1. Read all non-test `lat.md/*.md` docs plus root `README.md`; focused on
   [[lat.md/land-water.md#Drainage]], [[lat.md/land-water.md#Water operations]],
   [[lat.md/crops.md#Soil]], [[lat.md/crops.md#Yield and harvest]],
   [[lat.md/finance.md#Ledger]], [[lat.md/scoring.md#NAV and outcomes]], and the tool docs.
2. No v1/v2 folder exists for this scenario (new prompt 63). Findings are derived **fresh** from
   current source and seed-1 probes; post-v2 remediation context is used only where verified.
3. Adopted the persona; all probes used seed `1` via `createRun` → `createSession` → `invokeTool`
   (no live model provider). Helper math was also probed directly.
4. Traced every section-3 stage for exposure / reachability / functional settlement.
5. Verified against the section-4 source symbols (line numbers re-derived from current code).

Probe evidence (seed `1`, captured): `get_field_status` / `manage_water_ops status` /
`get_infrastructure_status`; `install_tile` cost `3,800,000c` for 40 acres, cash `10,000,000 →
6,200,000`, `structures`/`cash` ledger posting; outlet set to `controlled` and read back;
`tileBlowoutProbability({rainMm:50,slopePct:3,outletControl:'controlled'})` and `...'free'`
both `0.059666...` (identical); forced blowout at day 92 produced `TILE_BLOWOUT` notice +
`repair_tile` work order in `proposed` status with `machine=null, operator=null`, and
`applyFieldOperationCompletion` cleared the blowout and posted `304,000c`; a low-condition
ditch failed at day 92 with `INFRASTRUCTURE_FAILED` notices; full-season profit
`-5,407,987c` (control) vs `-9,207,987c` (tile), a difference of exactly the `3,800,000c`
install cost.

## Bottom line (FRESH)

**What works now (verified):** Tile installation is a real, settled mutation (`install_tile`
charges cash and posts to `structures`). Drainage genuinely reaches the simulation in three
places: `tileReopensField` → `field.trafficable` in the standard agronomy tick,
`drainedWaterloggingFactor` → crop `physicalQuality`, and `stormTileBlowoutProbability` +
`applyTileBlowout` → blowout notices plus a `repair_tile` work order whose completion handler
posts the repair bill and restores condition. Infrastructure register / inspect / repair tools
mutate real state, night failures are live on owner-only farms, and failed assets block field
work through the scheduler. The post-v2 work-order completion wiring is intact.

**What breaks now:** The persona's signature lever — **controlled drainage — is cosmetic**.
`manage_water_ops action=outlet` writes `outletControl`/`outletSetDay`, but no drainage or
blowout math reads them; free vs controlled produce identical numbers. `outletBlocked` cannot be
set by any tool, so the blocked-outlet branch of the design-coefficient math is unreachable.
The observation surface never shows drainage state: neither `get_field_status` nor
`buildObservation` exposes tile, blowout, outlet, waterway, or inspection-due state. Auto-queued
tile repairs sit `proposed` with no machine/operator and need a manual `activate_work_order`.
Most published drainage helpers (daily drainage, trafficability gain, sediment loss, condition
decay, waterway conveyance, annual maintenance, yard-runoff routing) have **no callers**, so no
sediment/erosion charge, no tile ageing, and no waterway maintenance ever settle. A fixed-seed
year does not reward drainage on its own: the tile-only run is exactly the install cost worse
than control, and the repo-wide profitability floor remains open.

## Findings at a glance

| ID | Severity | Status | Summary |
|----|----------|--------|---------|
| D-01 | High | NEW | `outletControl`/`outletSetDay` written but never read by any drainage math — controlled drainage is a no-op. |
| D-02 | High | NEW | `outletBlocked` is un-settable via any public tool; blocked-outlet scaling is unreachable. |
| D-03 | High | NEW | `get_field_status` / `buildObservation` expose no drainage, blowout, outlet, waterway, or inspection-due state. |
| D-04 | Medium | NEW | Blowout repair work orders are auto-created `proposed` with no machine/operator; manual `activate_work_order` required or the tile stays at 15% flow. |
| D-05 | Medium | NEW | Ten published drainage helpers have no callers: no daily drainage, sediment charge, condition decay, maintenance cost, or waterway degradation. |
| D-06 | Medium | NEW | `install_tile` duplicates the `installTile` helper and ignores caller design-cost inputs (spacing/depth) in pricing. |
| D-07 | Low | NEW | Fixed-seed 365-day year does not reward drainage; tile-only run is exactly the install cost worse than control; profitability floor still open. |
| W-01 | — | FIXED (verified) | Post-v2 work-order completion wiring: `repair_tile` → `applyTileRepairCompletion` posts cash and clears blowout; night infra failures run on owner-only farms. |

Status legend: **NEW** = surfaced by this fresh audit; **FIXED (verified)** = current code confirms
the path is wired and settles; **still-open** = known external-data/product-decision item.

## Severity legend

- **High** — a persona-defining action is cosmetic or unobservable; the strategy cannot be run as designed.
- **Medium** — real mechanic exists but is unreachable, un-settled, requires manual recovery, or is dead code.
- **Low** — calibration/economics/advisory; mechanic works but the strategy is not rewarded.

## Document map

| Stage | Document |
|-------|----------|
| 1. Orientation | [01-orientation.md](01-orientation.md) |
| 2. Installation | [02-installation.md](02-installation.md) |
| 3. Operation | [03-operation.md](03-operation.md) |
| 4. Failure | [04-failure.md](04-failure.md) |
| 5. Infrastructure | [05-infrastructure.md](05-infrastructure.md) |
| 6. Field payoff | [06-field-payoff.md](06-field-payoff.md) |
| 7. Profit | [07-profit.md](07-profit.md) |
| Ranked findings + fixes | [findings-and-fixes.md](findings-and-fixes.md) |
