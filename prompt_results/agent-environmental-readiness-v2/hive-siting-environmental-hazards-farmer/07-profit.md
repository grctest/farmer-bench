# 07 — Profit

## Scope

Does a fixed-seed 365-day year reward careful, hazard-aware siting and punish lethal sites, or are siting scores cosmetic?

## Design intent

- `README.md` — a run is scored on net asset value at year end (holding mark and forced-liquidation mark); 365 days, 4 phases a day, 1,460 ticks.
- `lat.md/livestock.md` — honey is a saleable product; `harvestCapacity`, `buyerStanding`, `resolveHoneyOversupply`.
- `lat.md/cli-and-operations.md` / `lat.md/runner-scripts.md` — fixed-seed reference year and lifecycle drivers.

## Source map

- `src/farmbench/runner/lifecycle-drivers.ts#apiary_season_loop` (line 919) — only calls `manage_bees inspect`.
- `src/farmbench/runner/lifecycle-drivers-environmental.ts:979-988` — the `hive-siting-environmental-hazards-farmer` "lens".
- `src/farmbench/engine/bees.ts#createApiarySystem` — the seasonal honey/value settlement.
- `src/farmbench/engine/facade.ts#endPhase` — the phase tick used by a real run.
- `src/farmbench/tools/livestock/registry-livestock-sales.ts` — `sell_product` (honey outlet).

## What works (runtime-probed)

- The engine-level reward exists and is material:
  - A careful yard site retains **9.81 kg** of honey by day 240 vs **7.53 kg** on a stock route (**−23%**) and **7.98 kg** at a water point.
  - Year-end hive value: **25,361 c** (yard) vs **20,166 c** (stock route), **21,188 c** (water point), **22,264 c** (spray-adjacent).
  - Harvest at day 180 yields 13 lb / 5,850 c (yard) vs 10 lb / 4,500 c (stock route).
- Repositioning to a safe site is cheap relative to the loss: 1,084 c and 3 health to move 0.5 km, and the hazard clears on the next tick (`runtime-probed`).
- A drone/spray coordination path (pollinator notice) suppresses the drift hit, so coordination is a real lever.

## What is broken or missing for an AI agent

1. **[High] Harvested honey cannot be converted to cash through the standard outlet.** `sell_product` returns `TRACEABILITY_INCOMPLETE` for the harvest-produced lot (`06-honey-impact.md`), so the engine-level honey reward cannot be realised as NAV through the public tool loop. The day-180 lots remain in inventory.
2. **[Medium] There is no real 365-day siting comparison lens.** The registered `hive-siting-environmental-hazards-farmer` lens in `src/farmbench/runner/lifecycle-drivers-environmental.ts:979` is a `lotLens(...)` call: it injects a synthetic `honey_extracted` lot (100,000 c / grade A vs 25,000 c / grade processing) into the state and compares the outcome. It exercises the price of a honey lot, not the siting model. The only apiary driver, `apiary_season_loop`, calls `manage_bees inspect` each phase; it never establishes, places or repositions a colony. There is no fixed-seed reference run that compares a hazard-aware year against a lethal-site year.
3. **[Medium] The public dispatcher cannot complete a 365-day year in a reasonable audit window** (≈0.8–1.6 s per `endPhase` in this environment; 1,460 ticks ≈ 20–40 minutes per arm), so no full-year dispatcher probe was run. The seasonal evidence in this report comes from 1,460 ticks of `createApiarySystem` (the exact settlement system) plus dispatcher probes for the tool legs.
4. **[Low] The profit signal is mostly in hive value.** Because the honey-to-cash leg is blocked and the per-pound price is flat across sites, the NAV difference is dominated by the `valueCents × (1 - sitingHazard)` mark rather than by realised honey revenue.

## Fix

- Fix the honey traceability gate (HS-03) so harvested honey can be sold; then the siting reward realises as cash.
- Replace the `lotLens` with a real siting counterfactual in `lifecycle-drivers-environmental.ts`: on a fixed seed, establish a colony, place it at `yard` (careful arm) vs `stock_route` (control arm), run 365 days of the apiary system (or `apiary_season_loop` with a real siting script), and compare NAV. Alternatively add a scripted siting arm to `apiary_season_loop` that places at a safe site, harvests and sells.
- Add a fixed-seed reference expectation for the delta in `docs/reference/scripted-year-baseline.json`.
- After the traceability fix, re-run the day-180 harvest → sale probe and record the realised cash delta in `verification.md`.
