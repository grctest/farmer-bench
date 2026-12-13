# Verification

## What this audit did

- Read the design docs named by the prompt (`README.md`, `lat.md/crops.md` sections on
  planting timing and yield, `lat.md/weather.md`, `lat.md/season-workflows.md`,
  `lat.md/information-programs.md`, tool docs) and followed their source links.
- Traced the stage loop: stage ladder -> `evaluateCropKillGates` -> thermal quality ->
  cumulative quality -> harvest loss and shatter -> lot and sale.
- Compared the heat loss curve, the heat kill gate and the alert threshold.

## What this audit did not do

- No test suite, no `bun run check`, no `lat check` chain (rerun rules).
- No app run, no dispatcher probe, no live model provider. Runtime behavior is
  **not re-probed**.
- No source, test, catalog, config or `lat.md` change; only this target folder was
  written.

## Evidence limits

- "Works" means the path exists, is reachable from a registered tool, and performs a
  real mutation or observation - not that it was observed at runtime.
- The 32 C kill behavior is read from the code, not observed in a run.
- The declared-vs-live extreme comparison comes from the published constants and the
  `aspirationalExtremeIds` metadata.
- Profit consequences are argued from settlement wiring, not measured.
