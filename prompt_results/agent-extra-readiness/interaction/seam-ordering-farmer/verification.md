# Verification - seam ordering

## What was verified (source-verified)

- Canonical order and slot positions: `src/farmbench/engine/tick.ts:33-50`.
- Tick driver, exact-set assertion, order validation and `completedClock`:
  `tick.ts:87-163`.
- Live tick callers: `src/farmbench/engine/facade.ts:344`,
  `src/farmbench/runner/phase-advance.ts:116`, session assembly
  `src/farmbench/runner/dispatcher.ts:414-447`.
- Standard assembly (scheduler before agronomy):
  `src/farmbench/engine/systems.ts:142-231`.
- Producer write of `trafficable`: `src/farmbench/engine/agronomy.ts:1227`,
  `1301-1308`, `1430-1444`, `1534`.
- Consumer reads: `src/farmbench/engine/scheduler/index.ts:965-968`,
  `1235-1238`, `1724-1727`, `1803-1806`, `623-635`.
- Post-agronomy consumer for contrast:
  `src/farmbench/engine/machinery-system.ts:1115`.
- Observation stamp: `src/farmbench/engine/observe.ts:960-964`,
  `3736-3737`; views `observe-views.ts:1904-1916`, `2732-2742`;
  `src/farmbench/tools/registry/observability.ts:590`, `641`, `2397`, `2841`.
- Booking-time gate on live soil:
  `src/farmbench/tools/registry-work-orders.ts:653-657`,
  `registry-work-order-planting.ts:832-840`, `1778-1786`.
- Manual resume context: `src/farmbench/tools/registry/scheduler.ts:1530-1549`.
- Work-window cache: `src/farmbench/engine/work-windows.ts:148-186`,
  `src/farmbench/engine/labor-system.ts:553`.
- Soil trafficability authority: `src/farmbench/engine/soil.ts:463-474`,
  `677-679`; drainage reopen `tile-drainage.ts:387`.
- Determinism: `lat.md/simulation.md:25-31`, `src/farmbench/core/rng.ts`,
  `src/farmbench/core/canonical.ts`; grep for `Math.random`/`Date.now` over
  `src/farmbench/engine` returned comments only.
- Pinned order test: `tests/unit/engine/tick.test.ts:73-93`; cross-file order
  test (no scheduler assertion):
  `tests/unit/agent-readiness-v2-p2-crossfile.test.ts:412-425`; scheduler gate
  tests: `tests/unit/engine/scheduler-gate.test.ts:710-808`.

## What was not verified

- No runtime probe, no dispatcher call, no 365-day fixed-seed run and no full
  test suite: this batch is source-only by rule, so runtime behaviour is
  **not re-probed**.
- The magnitude of wasted work/fuel/wear from the one-phase trafficability lag was not measured; it needs a season run.
- No two-run hash comparison was executed for replay determinism.

## Queries and reads used

- `read` of `src/farmbench/engine/tick.ts`, `systems.ts`,
  `facade.ts:280-400`, `agronomy.ts:1220-1560`, `agronomy.ts:1560-1740`,
  `agronomy.ts:1900-2226`, `scheduler/index.ts:1-120`, `600-740`, `840-1000`,
  `1120-1250`, `1470-1560`, `1688-1840`, `2200-2520`, `2520-2636`,
  `machinery-system.ts:180-395`, `540-660`, `1090-1130`,
  `observe.ts:940-985`, `3330-3429`, `3700-3760`,
  `observe-views.ts:1895-1925`, `2732-2742`,
  `work-windows.ts:148-370`, `labor-system.ts:540-600`, `soil.ts:455-500`,
  `clock.ts:1-130`, `carry-over.ts:579-830`, `marketing-contracts.ts:240-300`,
  `tests/unit/engine/tick.test.ts`, `tests/unit/engine/scheduler-gate.test.ts`
  (grep), `tools/registry/observability.ts:480-650`, `2370-2410`,
  `2820-2855`, `tools/registry-work-orders.ts:640-670`,
  `tools/registry/field-work.ts:180-215`, `tools/registry/scheduler.ts:1520-1560`.
- `grep` for `trafficab`, `runTick`, `createStandardSystems`, `CANONICAL_SYSTEM_ORDER`,
  `Math.random|Date.now|new Date(`, `trafficOverride`, `gddScale` over
  `src/` and `tests/`.
- `lat.md` reads: `simulation.md`, `scheduler.md`, `architecture.md`
  (rulesets section), `state-seams.md`, `tool-domains.md` (schema fallbacks),
  plus targeted greps over all documented `lat.md` files.

## Evidence summary

| Claim | Evidence | Class |
|---|---|---|
| 16-slot order, scheduler (3) before agronomy (4) | `tick.ts:33-50` | source-verified |
| One validated tick path with exact set | `tick.ts:87-163`, `facade.ts:344` | source-verified |
| Agronomy writes trafficability every tick (except skip set) | `agronomy.ts:1430-1444`, `1534` | source-verified |
| Scheduler reads it at five gates | `scheduler/index.ts:623-635`, `965-968`, `1235-1238`, `1724-1727`, `1803-1806` | source-verified |
| Same-tick dependency unmet for scheduler | order + `fieldById` from pre-agronomy state (`scheduler/index.ts:710-712`) | source-verified (derived) |
| Machinery sees fresh value | `machinery-system.ts:1115` | source-verified |
| Observation stamp is the read clock | `observe.ts:960-964` vs `3736-3737` | source-verified |
| Manual resume ignores trafficability | `tools/registry/scheduler.ts:1530-1549` | source-verified |
| Season-level evidence | not run | runtime not re-probed |
