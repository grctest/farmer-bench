# Verification

## What this audit did

- Read the design docs named by the prompt (`README.md`, `lat.md/crops.md#Yield and
  harvest`, `lat.md/weather.md`, `lat.md/land-water.md`, tool docs) and followed their
  source links.
- Traced the stage loop: observation/forecast -> `settleFieldWeatherAndSoil` ->
  `updateSoilWithFlux` -> `etDeficitYieldFactor`/`waterStressKyDiagnostics` ->
  daily quality -> harvest settlement.
- Compared ET actual and ET potential bases line by line (finding D-1).

## What this audit did not do

- No test suite, no `bun run check`, no `lat check` chain (rerun rules).
- No app run, no dispatcher probe, no live model provider. Runtime behavior is
  **not re-probed**.
- No source, test, catalog, config or `lat.md` change; only this target folder was
  written.

## Evidence limits

- "Works" means the path exists, is reachable from a registered tool, and performs a
  real mutation or observation - not that it was observed at runtime.
- The Kc bias is derived by reading the two call sites; it was not measured in a run.
- Profit consequences are argued from settlement wiring, not measured.
- The `irrigated` flag's real-world effect was not exercised (the persona does not
  irrigate).
