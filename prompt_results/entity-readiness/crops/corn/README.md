# The corn-field farmer (FarmBench individual-entity audit)

Static, source-first audit of `prompts/plan-prompt/crops-01-corn.md` for the single
entity `corn` ("Corn (field)"). Re-derived from the current tree on 2026-12-29.

## Verdict

**Fully functional (all flagged findings implemented and verified on 2027-01-01).**

Original audit (2026-12-29): the end-to-end corn loop existed in source — catalog
identity, soil/site pricing, nutrient uptake and export, GDD/weather stress,
planting calendar, growth monitoring, harvest timing and grading, combined-harvest
execution, settled sale economics across outlets, storage/spoilage-to-price,
refusal/fallback and ledger/NAV/invariants — with every named anchor resolved to an
exported symbol. Four material gaps kept it below fully functional at audit time:
the published corn harvest window was not enforced at settlement (F-02), high-wind
green snap had no live caller (F-03), the calibrated planting optimum disagreed with
the published catalog optimum (F-04), and corn had no immature-grain dock for a
mature stand cut before the window (F-07). Two Low findings covered a dead growth
helper (F-05), duplicated variety catalogues (F-06), and one dead exported helper
(F-01).

Post-implementation status (2027-01-01): F-01 through F-07 are all implemented and
verified by deterministic regression tests (see
[findings-and-fixes.md](findings-and-fixes.md) "Implementation status"). Corn now
enforces its Sep 20–Nov 10 (corn_early Sep 5–Oct 15) harvest window, prices
green-snap wind loss on vegetative stands, settles planting date against the
published Apr 25–May 20 optimum on both whole-field and zoned stands, applies an
immature-grain dock, publishes every `plant_field`-accepted variety in
`get_crop_guide` with matching GDD/yield, and has no zero-caller weather/phenology
helpers in scope.

- **Economic result**: not computed. No fixed-seed 365-day dispatcher run was
  executed (runtime probing was not authorised). Source-derived cost/revenue terms are
  present and wired, but neither one seed nor the scripted reference proves corn
  profitability. This remains true after the fixes.

## Provenance and evidence classes

- `source-verified` — all statements in the evidence matrices were checked against the
  current `src/` tree and `lat.md/` documentation on 2026-12-29.
- `committed-artifact` / `historical` — not relied on for current status.
- `runtime-probed` — none. No fixed-seed dispatcher probe, `bun test`, check chain, or
  live provider call was run.

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [stage-01-identity.md](stage-01-identity.md)
- [stage-02-site-soil.md](stage-02-site-soil.md)
- [stage-03-nutrition.md](stage-03-nutrition.md)
- [stage-04-weather.md](stage-04-weather.md)
- [stage-05-practices.md](stage-05-practices.md)
- [stage-06-planting-calendar.md](stage-06-planting-calendar.md)
- [stage-07-growth-monitoring.md](stage-07-growth-monitoring.md)
- [stage-08-harvest-timing.md](stage-08-harvest-timing.md)
- [stage-09-harvest-execution.md](stage-09-harvest-execution.md)
- [stage-10-sale-economics.md](stage-10-sale-economics.md)
- [stage-11-storage.md](stage-11-storage.md)
- [stage-12-unsellable.md](stage-12-unsellable.md)
- [stage-13-profit-repeatability.md](stage-13-profit-repeatability.md)
