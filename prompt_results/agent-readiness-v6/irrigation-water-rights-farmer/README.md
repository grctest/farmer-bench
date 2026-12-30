# Prompt: The irrigation and water-rights farmer

Source audit of `prompts/scenario-prompts/27-irrigation-water-rights-farmer.md`, re-derived from
the current `src/` and `lat.md/` tree on 2026-12-29.

## Verdict

**Partially functional**

- **Technical support**: every water tool is registered, provider-visible and reachable on paper,
  and the un-zoned settlement path (`applyIrrigateCompletion`) wires rights, well capacity,
  energy, soil water, VRI, stage weight, frost and winterisation end-to-end. However, on the
  standard opening field — which always carries two zones — the scheduler routes `irrigate_run`
  completions through `applyZoneDECommit`, which bypasses `applyIrrigateCompletion` completely.
  The irrigating farmer therefore gets unlimited, cost-free, agronomically inert water on the
  default field (**IRR-01**, Critical). Two further High defects follow (**IRR-02** water
  amplification through VRI × stage weighting; **IRR-03** a live unit-test/implementation
  contradiction). Four Medium and four Low defects cover visibility, dead tools and caller-set
  state.
- **Economic result**: **not demonstrated**. No fixed-seed 365-day dispatcher run was executed.
  The published reference-year attempts lose money on seeds 1-3, and generic reference
  profitability does not establish this persona. Source arithmetic bounds the water cost stack
  (§7) but does not prove persona profitability.
- **Runtime**: not re-probed. Operator authorization for a fixed-seed dispatcher probe was not
  supplied, so no runtime success is claimed.

## Fixed frame used for reasoning

| Parameter | Value | Note |
|---|---|---|
| Seed | not executed | static audit; no dispatcher probe |
| Ruleset | `realism_v1` | `resolveRunConfig` default (`engine/run-config.ts`) |
| Difficulty | `standard` | opening cash 10,000,000 cents |
| Opening scenario | default `buildStartingState` | 40-ac `home_place_40` starting lease, field `F-001` (`home_yard`, `shed`, `hopper`), two opening strip zones + `gridRef` |
| Horizon | 365 days (4 phases/day, 1,460 ticks) | second irrigation cycle considered in §7 |

## Evidence classes

- `source-verified` — read from current `src/` (and `lat.md/` for intent) on 2026-12-29.
- `committed-artifact` — checked-in data/artifacts (e.g. `docs/reference/scripted-year-baseline.json`,
  in-repo unit tests read but not executed).
- `runtime-probed` — **none** in this pass.
- `historical` — prior audit numbers used only as leads; every status re-derived from source.

## Findings at a glance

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
- No `src/`, test, catalog, config or `lat.md/` file was modified.
