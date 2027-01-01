# Corn → soybean rotation seam (FarmBench individual-entity audit)

Source-first audit of the two-entity hand-off: a corn year's nutrient export and
continuous-corn penalty carried into the following soybean year (and back).
Re-derived from the current tree on 2026-12-29 for
`prompts/plan-prompt/crops-18-corn-soybean-rotation-seam.md`.

## Overall verdict

**Post-implementation verdict (2027-01-01): Fully functional.** Every finding
F-01 through F-10 is implemented in the current tree and verified by targeted
tests (see the Implementation status section of
[findings-and-fixes.md](findings-and-fixes.md) and
[verification.md](verification.md)). The continuous-corn 5/10/15% yield
ceiling now fires on the default zoned harvest path, the strict rotation
refusal is reachable through the closed `plant_field` schema on both planting
paths, the legume N credit is derived from the season's tracked biological
fixation inside `settleCropNutrientsAtHarvest` (no flat minted add), zoned
nutrient state is observable through `get_nutrient_status` with a `zoneId` and
on the zoned harvest lot, zoned planting publishes rotation telemetry, the
double-crop field-history rule is documented and consistent, and an
end-to-end two-cycle corn→soybean integration test runs on the canonical
opening with invariants checked at every hand-off.

**Original audit verdict (2026-12-29, historical): Partially functional** —
the history write, the soybean legume-N hand-off and the whole-field
continuous-corn ladder are real and wired, but the documented 5/10/15%
continuous-corn yield ceiling is bypassed on **zoned fields**, which is the
only mode in the current single realism build (every opening field carries
two zones). The strict rotation refusal is also unreachable through the public
`plant_field` schema, and the legume credit is a minted, non-conserving add.

- **Technical support (post-implementation):** Fully functional. All ten
  findings are implemented and covered by targeted tests; no report finding is
  left open.
- **Economic result (post-implementation):** Source-derived and
  integration-tested at the seam: the zoned second/third/fourth continuous
  corn year settles at ×0.95/×0.90/×0.85 and resets after soybean; a harvested
  soybean banks only the tracked fixed N surplus over export; corn after
  soybean still receives the +2% establishment quality credit. A full 365-day
  fixed-seed dispatcher profitability run was not re-probed (scope-limited).

## Evidence classes used

- `source-verified` — read from the current `src/` tree in this pass.
- `committed-artifact` — asserted by committed tests (not executed here).
- `historical` — carried from prior reports or prompt notes only.

**No runtime probe was performed.** No fixed-seed dispatcher run was executed
(operator authorization was not given); runtime behaviour is therefore marked
"not re-probed" in every stage document.

## Fixed audit context

| Setting | Value |
|---|---|
| Engine seed convention | `farmbench` default run seed (`OPENING_SEED`) |
| Ruleset | `standard` (`configId: 'standard'`) |
| Opening scenario | `buildStartingState` F-001, 40 ac, 2 zones, soil N 95 kg/ha, cash 10,000,000c |
| Horizon | 365 days / 1 crop year (4 phases × 365 = 1,460 ticks) |
| Starting inventory | No seed lot (seed must be ordered via `order_input`) |

## Report contents

- [verification.md](verification.md) — anchor, exposure and evidence checks
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regression scenarios
- [stage-1-history-write.md](stage-1-history-write.md)
- [stage-2-continuous-corn-penalty.md](stage-2-continuous-corn-penalty.md)
- [stage-3-rotation-acceptance.md](stage-3-rotation-acceptance.md)
- [stage-4-nutrient-handoff.md](stage-4-nutrient-handoff.md)
- [stage-5-repeatability.md](stage-5-repeatability.md)

## Method

- Re-derived current reality from `TOOL_REGISTRY` → `providerVisibleTools` /
  `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` /
  `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation →
  scheduler/Night → observation → invariants → ledger/NAV.
- Traced callers of every named helper with `rg` across `src/` and `tests/`.
- Prior reports (including the previous files in this folder) were not treated
  as evidence of current status.
