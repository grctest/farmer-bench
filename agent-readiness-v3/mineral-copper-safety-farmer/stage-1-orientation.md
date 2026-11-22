# Stage 1 — Orientation: does the agent see what is missing?

## Intended behavior (from lat.md)

The world is a four-phase, 365-day clock whose Night passes produce the reports an agent plans against (`lat.md/simulation.md#Phase clock`, `lat.md/livestock-systems.md#Nutrition and growth`). A mineral balancer must see deficiency signals and condition drift before it acts. The design intent is that `buildObservation` plus read tools surface the relevant state: "get_herd_status publishes each herd's ledger-derived care ages, neglect flag and reasons… so an agent can see due feed, water, bedding, vet and inspection work without hidden truth" (`lat.md/livestock.md#Herds`), and BCS trend / mineral balance are published through `get_welfare_report` (`lat.md/nutrient-herd-detail.md#Body condition and hazards`).

## What works now (seed-1 probe)

- `get_herd_status` is exposed, phase `*`, and reachable. For each herd it returns `conditionScore`, `feedQuality`, `waterQuality`, `care`, `standstill`, `colostrum`, and a `minerals` object with `inventoryKg`, `daysSinceSupplemented`, `deficiencyFlags`, `deficient`, `dailyNeedKg`. Probe: after `set_mineral_deficiencies(... ['copper','selenium'])`, `get_herd_status` returned `minerals.deficiencyFlags: ['copper','selenium']`, `deficient: true` (`src/farmbench/tools/registry/foundation.ts:137-230`, `src/farmbench/engine/livestock-nutrition.ts:143-163`).
- `get_welfare_report` is exposed and returns `bcsTrend` and `mineralBalance` (the `MineralBalanceReport`: days of cover, flags, days since supplemented) for tracked/mineral herds (`src/farmbench/tools/registry/animal-care.ts:487-518`, `src/farmbench/engine/livestock-nutrition.ts:257-278`).
- `track_condition` seeds the bounded 14-entry score buffer that the Night tick appends to, so `bcsTrend` becomes real direction data (`src/farmbench/tools/registry/animal-care.ts:527-576`, `src/farmbench/engine/livestock-depth.ts:35`, `src/farmbench/engine/livestock-depth.ts:137-149`).
- `get_inventory` exposes lot `productId`s, so an agent can tell `sheep-mineral` from `mineral-mix` before dosing.

## What is broken or missing now

- **No mineral/deficiency data in the per-turn observation.** `buildObservation` emits `herds[]` with id, species, head, feed/water reserves, health, product units, weight, lactation/breeding fields — but no `minerals`, `deficiencyFlags`, or copper field (`src/farmbench/engine/observe.ts:643,678-720`). `deriveAlerts` has no mineral, copper, or feed-hazard alert (`src/farmbench/engine/observe.ts:1773-1888`). Orientation requires the agent to *know* to call `get_herd_status`/`get_welfare_report`; a `minerals low` flag can sit unnoticed. (MC-04)
- **Deficiency flags are caller-invented, not diagnosed.** The only write path is `set_mineral_deficiencies` / `set_deficiencies` / `record_deficiencies` (`src/farmbench/tools/livestock/registry-livestock-followups.ts:654-710`, action table at 1042-1044). The pure helper `mineralDeficiency(...)` exists but is only re-exported from `livestock.ts`, never called by simulation or a tool (`src/farmbench/engine/livestock-depth.ts:153`, `src/farmbench/engine/livestock.ts:603`). There is no "assess deficiencies" tool that derives flags from diet or herd truth. (MC-01/MC-04)
- **"Condition drift" is visible but not mineral-driven.** The BCS trend comes from `conditionDrift`, which consumes feed/water sufficiency, health, thermal stress, and disease — not mineral balance (`src/farmbench/engine/livestock-reserves.ts:124-168`). So the instrument the persona reads cannot attribute drift to minerals.

## Exact fixes

1. Add a `minerals` slice to each `Observation.herds[]` entry in `buildObservation` (`src/farmbench/engine/observe.ts:678`) populated by `mineralStatus(herd, clock)` and `mineralBalanceReport(herd, clock)`, mirroring `get_herd_status`.
2. Emit a medium-severity `minerals` alert when `mineralStatus(...).deficient` or `daysOfCover < 2`, and a high-severity alert when a sheep herd's active feed/mineral lot is `mineral-mix` (copper risk). Place both in `deriveAlerts` (`src/farmbench/engine/observe.ts:1773`).
3. Add a read tool `assess_herd_minerals` that calls `mineralDeficiency` / `mineralBalanceReport` and returns derived deficiency recommendations, so flags need not be caller-supplied; wire `manage_livestock` `set_mineral_deficiencies` to record its provenance.
4. If mineral balance is meant to drive condition, thread a `mineralSufficiency` input into `conditionDrift` (`src/farmbench/engine/livestock-reserves.ts:124`) and feed it from `mineralBalanceReport.daysOfCover` in the Night tick.
