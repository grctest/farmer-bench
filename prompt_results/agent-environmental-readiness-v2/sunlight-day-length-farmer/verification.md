# Verification

## What this audit did

- Read the design docs named by the prompt (`README.md`, `lat.md/crops.md#Crop
  development`, `lat.md/weather.md`, `lat.md/season-workflows.md`, tool docs) and
  followed their source links.
- Traced each stage from tool -> engine -> stand state -> observation:
  `get_field_status` / `get_climate` / observation field blocks -> `quarterlyCropGdd`
  -> `effectiveGddForDay` -> `stageForStandGdd` -> harvest gates.
- Checked the Ames anchor is a real station and that day length uses its latitude.

## What this audit did not do

- No test suite, no `bun run check`, no `lat check` chain (rerun rules).
- No app run, no dispatcher probe, no live model provider. Runtime behavior is
  **not re-probed**.
- No source, test, catalog, config or `lat.md` change; only this target folder was
  written.

## Evidence limits

- "Works" means the path exists, is reachable from a registered tool, and mutates or
  reports real state. It does not mean the behavior was observed at runtime.
- The claim that winter wheat cannot mature in-year is derived from the catalog
  planting/harvest windows plus the Jan 1-Dec 31 run horizon, not from a run.
- The test-suite claim about a day-neutral counterfactual comes from `lat.md/crops.md`
  describing `tests/unit/engine/enh-weather-calibration.test.ts`; the test was not run.
- Profit consequences are argued from settlement wiring, not measured.
