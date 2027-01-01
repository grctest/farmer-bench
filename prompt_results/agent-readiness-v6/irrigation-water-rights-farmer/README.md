# Prompt: The irrigation and water-rights farmer

Source audit of `prompts/scenario-prompts/27-irrigation-water-rights-farmer.md`, re-derived from
the current `src/` and `lat.md/` tree on 2026-12-29.

## Verdict

**Fully functional (technical support); persona economics not demonstrated**

- **Technical support**: all eleven findings are implemented and verified against the current
  `src/` tree (see [findings-and-fixes.md](findings-and-fixes.md) § Implementation status and
  [verification.md](verification.md)). The default zoned opening field routes `irrigate_run`
  through `applyIrrigateCompletion` once per order (rights, well capacity, energy, stage/VRI
  bound to the metered depth), wells and pivots wear through engine paths, pre-freeze forecasts
  alert before the freeze, and the schema/alias drift is closed. Evidence class is
  `runtime-probed` via the targeted regression suite plus `source-verified` anchors.
- **Economic result**: **not demonstrated**. No fixed-seed 365-day dispatcher run was executed;
  a full-season fixed-seed probe remains the only missing economic evidence. Source arithmetic
  bounds the water cost stack (§7) but does not prove persona profitability.
- **Runtime**: targeted regression suite green (15/15), plus the touched existing unit files.

## Fixed frame used for reasoning

| Parameter | Value | Note |
|---|---|---|
| Seed | fixed per-test seeds | targeted dispatcher/unit regressions; no 365-day probe |
| Ruleset | `realism_v1` | `resolveRunConfig` default (`engine/run-config.ts`) |
| Difficulty | `standard` | opening cash 10,000,000 cents |
| Opening scenario | default `buildStartingState` | 40-ac `home_place_40` starting lease, field `F-001` (`home_yard`, `shed`, `hopper`), two opening strip zones + `gridRef` |
| Horizon | 365 days (4 phases/day, 1,460 ticks) | second irrigation cycle considered in §7 |

## Evidence classes

- `source-verified` — read from current `src/` (and `lat.md/` for intent).
- `committed-artifact` — checked-in data/artifacts (e.g. `docs/reference/scripted-year-baseline.json`).
- `runtime-probed` — targeted unit/dispatcher tests executed on 2026-12-31.
- `historical` — pre-remediation audit numbers preserved under the snapshot below.

## Findings at a glance

| ID | Severity | Status | Summary | Evidence |
|---|---|---|---|---|
| IRR-01 | Critical | Implemented and verified | Zoned `irrigate_run` routes through `applyIrrigateCompletion` once per order | runtime-probed (new suite) |
| IRR-02 | High | Implemented and verified | Stage weight is advisory; VRI × uniformity clamped to metered depth | runtime-probed (new suite) |
| IRR-03 | High | Implemented and verified | VRI unit test realigned to 50/150 with conservation invariant | runtime-probed (`precision-p2-fixes`) |
| IRR-04 | Medium | Implemented and verified | Pre-freeze forecast alert; seeded forecast sole authority | runtime-probed (new suite) |
| IRR-05 | Medium | Implemented and verified | Well condition wears per pumped ML; full well refused uncharged | runtime-probed (new suite, dryland) |
| IRR-06 | Medium | Implemented and verified | Pivot uniformity engine-owned; `inspect_pivot` advisory only | runtime-probed (new suite) |
| IRR-07 | Medium | Implemented and verified | `field.soil.waterMm` is the single zoned water truth | runtime-probed (new suite) |
| IRR-08 | Low | Implemented and verified | `schedule_irrigation` schema no longer advertises ignored `mm` | runtime-probed (new suite) |
| IRR-09 | Low | Implemented and verified | Orientation projects capacity and prices field well tariff | runtime-probed (new suite) |
| IRR-10 | Low | Implemented and verified | Partial acres refused; `acres` not echoed as ignored | runtime-probed (new suite) |
| IRR-11 | Low | Implemented and verified | `schedule_fertigation` accepts `rate_lb_ac` alias | runtime-probed (new suite) |

### Pre-remediation snapshot (2026-12-29 audit)

| ID | Severity | Status | Summary | Evidence |
|---|---|---|---|---|
| IRR-01 | Critical | open | Zoned-field irrigation bypasses `applyIrrigateCompletion`: no right use, no energy, no well-capacity draw, no stage/VRI effect, no field soil water | source-verified |
| IRR-02 | High | open | VRI × stage weighting produces up to 2.25 mm of soil water per 1 mm charged to the right | source-verified (arithmetic) |
| IRR-03 | High | open | `precision-p2-fixes` test still asserts the pre-fix acreage-weighted VRI depth (fails against current `settleVariableIrrigation`); F27-01 as worded is stale | source-verified |
| IRR-04 | Medium | open | No pre-freeze alert names frost protection; `forecastMinC` caller arg bypasses the weather-based arming gate | source-verified |
| IRR-05 | Medium | open | `test_well` is an economic sink: no path ever lowers well condition; +5 on a 100-capped well does nothing | source-verified |
| IRR-06 | Medium | open | `inspect_pivot` persists a caller-supplied `uniformityPct`; no engine process degrades a pivot | source-verified |
| IRR-07 | Medium | open | `zoneSoils[].waterMm` has no agronomy/yield reader (only nitrogen uptake), so zoned water is inert | source-verified |
| IRR-08 | Low | open | `schedule_irrigation` exposes `mm` in its schema but ignores the value | source-verified |
| IRR-09 | Low | open | `get_water_status` shows 0 capacity before the lazy right exists and quotes `DEFAULT_PUMP_EFFICIENCY`, not the well's | source-verified |
| IRR-10 | Low | open | `buy_water_right` echoes `acres` in `ignoredArgs` although it is validated; `right.acres` is always `field.acres` | source-verified |
| IRR-11 | Low | open | `schedule_fertigation` does not read the `rate_lb_ac` alias its sibling fertilizer tool accepts | source-verified |

## Report contents

- [verification.md](verification.md) — method, anchor table, arithmetic proofs, blockers
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes, positive/negative regressions
- [01-orientation.md](01-orientation.md) — stage 1 orientation
- [02-rights.md](02-rights.md) — stage 2 rights & well
- [03-scheduling.md](03-scheduling.md) — stage 3 irrigation scheduling
- [04-precision-water.md](04-precision-water.md) — stage 4 VRI & fertigation
- [05-frost-and-winter.md](05-frost-and-winter.md) — stage 5 frost & winterisation
- [06-settlement.md](06-settlement.md) — stage 6 settlement & sale gates
- [07-profit.md](07-profit.md) — stage 7 profit, repeat cycle, terminal state

## Method notes

- Every stage document carries an evidence matrix tying the public tool/action and schema,
  availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and
  invariant, observation/alert, ledger/NAV settlement, exact source symbol and evidence class.
- `prior/` and `probes/` were not present and were not created or touched.
- During the 2026-12-29 audit no `src/`, test, catalog, config or `lat.md/` file was modified.
  The 2026-12-31 implementation pass changed the files listed under
  [findings-and-fixes.md](findings-and-fixes.md) § Implementation status.
