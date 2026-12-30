# Prompt: The stock-water-freezing farmer

Audit report for `prompts/environmental-prompts/25-stock-water-freezing-farmer.md`.
Re-derived on 2026-12-28 from the current `src/` and `lat.md/` tree, with
fixed-seed dispatcher probes (seed `1`).

## Verdict

**Ready — the stock-water freeze loop is coherent end to end.** Every finding
in `findings-and-fixes.md` is implemented at the root cause and covered by a
targeted test or fixed-seed probe (see the implementation status table there):

- Rotation refusals (`WATER_FROZEN`, `PASTURE_REST_REQUIRED`) are registered
  domain rejections and return `rejected`, never `HARNESS_ERROR`.
- The observation nutrition block and `reserveAlerts` use the seeded day's
  `tMinC` and the shared heater authority, so `frozenWaterFraction`,
  `waterDaysRemaining` and `thirstTier` agree with `drinkableSharePct`.
- An empty reserve can be refilled from a working water source, direct fills
  hold up to a published 7-day reserve, `thaw` is a same-day service, and the
  3,500-cent trough heater is the durable option.
- A forecast-driven pre-night freeze alert fires before the first cold night.
- Rotation and grazing gates honour the herd's own trough heater, publish
  `drinkableWaterShare`, and no longer advertise an ignored `tMinC`.

## Overall evidence summary

| Check | Result |
|---|---|
| Source symbol anchors cited by the prompt | 8 checked, 0 missing |
| Cited source files | 10 checked, 0 missing |
| `lat.md` references | 5 checked, 0 unresolved |
| Fixed-seed dispatcher probes | 9 probes run, seed `1` |
| Zero-caller symbol anchors | 0 (`weatherYearFor` no longer present after F-13) |
| Full 365-day standard-system economic run | not run (cost); minimal system run only |

## Report contents

- [verification.md](verification.md) — anchors, paths and probe log
- [01-orientation.md](01-orientation.md) — freeze forecast, stock-water status, drinkable share, reserve cover, paddock water share
- [02-freeze-fraction.md](02-freeze-fraction.md) — `waterFreezeFraction` and how the agent learns the cut
- [03-quality-reserves.md](03-quality-reserves.md) — `reserveQualityReport`, thirst tiers, freeze-driven mortality
- [04-trough-heaters.md](04-trough-heaters.md) — `checkStockWater`, `installTroughHeater`, water-state mutation
- [05-rotation.md](05-rotation.md) — `checkRotation`, `paddockWaterShare`, frozen-paddock rest
- [06-alerts.md](06-alerts.md) — `waterOpsAlerts`, `thermalReserveForHerd`, warning lead time
- [07-profit.md](07-profit.md) — fixed-seed reward/punish for heater and reserve planning
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes

## Evidence classes used

- `source-verified` — read from current `src/` and/or `lat.md/` on this date.
- `runtime-probed` — exercised through the real dispatcher with seed `1` on
  the current tree (minimal `climate` + `livestock` + `finance` system set,
  `gridEnabled: false`, `livestockDetail: 'herd'`).
- `doc-verified` — checked against the required `lat.md` docs.

## Method and limits

- Probes ran with seed `1`, which produces 132 sub-zero days and 78 days at or
  below −5 °C in year 0; day 279 is −7.3 °C.
- The full standard system set costs ≈1.4 s per tick (≈35 min per year), so
  365-day runs used the minimal livestock/water system subset. The single
  `climate` + `livestock` + `finance` loop settles the freeze path, but it is
  not a complete standard-mode profit run.
- `prior/` and `probes/` were not present in this folder and were not created
  or modified; only the report files were overwritten.

