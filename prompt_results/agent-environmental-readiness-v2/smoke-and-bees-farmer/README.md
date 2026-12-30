# Prompt: The smoke-and-bees farmer

Audit of whether smoke days and wildfire restrict forage, taint honey, and
change apiary outcomes end-to-end through the public tool surface over a
365-day season. Re-derived on 2026-12-28 from the current `src/` and `lat.md`
tree, with fixed-seed (`1`) runtime probes of the engine and dispatcher.

## Overall verdict

**Ready — smoke and wildfire are live, calibrated, escapable and surfaced
end-to-end through the apiary readouts and public tool surface.**

- Smoke reaches the apiary end-to-end: the cached work-window smoke index
  scales `settlementForageIndex` (and therefore daily nectar gain and honey
  yield), directly debits colony health, and accrues `smokeTaintPct`, which
  downgrades `honeyGrade` and the lot's cash value at harvest/sale.
- `workWindowForDay`, `assessWorkWindow` and `SMOKE_RESTRICT_INDEX` are live
  and now calibrated: seed `1` has 19 restricted and 91 marginal days (was
  182 / 69) on the deterministic `weather.ops` stream, so clean air and a
  smoke-free season are attainable.
- Smoke taint is a honey-stock property: it accrues only on the
  Night tick while the colony holds honey, and harvest scales it down with the
  extracted share, so harvest timing and `manage_bees action=clean_storage`
  both change the settled grade.
- In-field pollination now shares the apiary's smoke and drought flight gates,
  so a smoke-restricted day cannot credit a flowering crop full service.
- `get_apiary_quality` now publishes `smokeIndex`, `smokeRestrictIndex`,
  `smokeTaintOnsetIndex`, `workWindow`, `forageGates`, `flyable` and
  `groundedReason` alongside the smoke-discounted `forageIndex`.
- Wildfire-smoke events (naturally rolled or armed via `arm_disaster_campaign`)
  raise the smoke index to `WILDFIRE_SMOKE_WORK_INDEX` (80), and observation,
  `manage_work_windows read`, the scheduler and the apiary all fold active
  events into the same effective index.
- All findings are implemented and verified; see
  [findings-and-fixes.md](findings-and-fixes.md#implementation-status).

## Evidence classes used

| Class | Meaning |
|---|---|
| `source-verified` | File/symbol resolved and inspected in the current tree. |
| `runtime-probed` | Executed on fixed seed `1` through engine modules or the dispatcher; no live model provider used. |
| `doc-derived` | Read from `lat.md` design docs or `README.md`. |

## Stage reports

- [01-orientation.md](01-orientation.md) — can the agent see smoke days, work-window flags and forage restrictions at the hives?
- [02-work-window-assessment.md](02-work-window-assessment.md) — `workWindowForDay`, `assessWorkWindow`, `SMOKE_RESTRICT_INDEX` and their consumers.
- [03-forage-restriction.md](03-forage-restriction.md) — does a smoke flag reduce bee flight, `forageIndex` and honey gain?
- [04-honey-taint.md](04-honey-taint.md) — does smoke taint honey, grade lots and settle into value?
- [05-wildfire-events.md](05-wildfire-events.md) — do wildfire-smoke events fire and connect to the apiary?
- [06-grain-only-smoke-damage.md](06-grain-only-smoke-damage.md) — `recordBinEntry` grain `smoke_damaged` vs honey smoke damage.
- [07-profit.md](07-profit.md) — does a fixed-seed year reward avoiding smoke and punish ignoring it?
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked defects and exact file/symbol fixes.
- [verification.md](verification.md) — symbol/anchor resolution and probe log.

## Probe summary (seed `1`)

Post-implementation probes are 2026-12-30; math probes unchanged by the
implementation keep their 2026-12-28 values.

| Check | Result | Evidence |
|---|---|---|
| Smoke-restricted days (index ≥ 55), full year | 19 / 365 (was 182) | `runtime-probed` |
| Marginal smoke days (35–54) | 91 / 365 (was 69) | `runtime-probed` |
| `forageIndex` at smoke 0 / 55 / 80 / 100 | 1 / 0.692 / 0.308 / 0 | `runtime-probed` |
| Day-150 honey gain, smoke 0 → 80 → 100 | 0.0301 → 0.0093 → 0 kg | `runtime-probed` |
| Full-year cumulative taint, never harvested | 43.2% (was 100%) | `runtime-probed` |
| Harvest 66 lb honey, taint 0 / 10 / 30 | grade A 33,000¢ / C 23,760¢ / processing 13,200¢ | `runtime-probed` |
| `get_apiary_quality` keys | has `smokeIndex`, `smokeBasis`, `smokeRestrictIndex`, `smokeTaintOnsetIndex`, `workWindow`, `forageGates`, `flyable`, `groundedReason` | `runtime-probed` |
| `get_observation` weather block (fresh session) | `smokeIndex: null`, `smokeBasis: 'work-window seam not enabled'` | `runtime-probed` |
| `get_observation` weather block (seam enabled) | `smokeIndex`, `smokeRestrictIndex`, `workWindow`, `workWindowForecast` | `runtime-probed` |
| `smoke-and-bees-farmer` counterfactual NAV delta | +72,000¢ (lot grade A → processing) | `runtime-probed` |
| Armed `wildfire_smoke` event | event active, effective smoke 80, work window `SMOKE_RESTRICTED` | `runtime-probed` |

## Scope

Lens only: smoke/wildfire effects on bee forage, honey grade and pollination.
Crop agronomy, cattle, poultry, greenhouse and marketing were inspected only
where a smoke flag could plausibly touch the apiary. Owner home life and
post-death succession are out of scope.

## Method

- Read `README.md` and the required non-test `lat.md` docs, focusing on
  `weather.md`, `events-markets.md`, `livestock.md` and
  `environmental-systems.md`, and grepped the remaining non-test docs for
  smoke/wildfire references.
- Traced every prompt-cited symbol in current `src/`, checking callers with
  `rg`.
- Ran fixed-seed (`1`) probes: season work-window distribution, per-day smoke
  → forage → honey gain, full-year apiary tick (live smoke vs clean air),
  harvest grading across taint levels, dispatcher tool-surface readouts, and
  an armed wildfire-smoke event.
- Existing report files in this folder were overwritten; no `prior/` or
  `probes/` directory exists or was modified.
