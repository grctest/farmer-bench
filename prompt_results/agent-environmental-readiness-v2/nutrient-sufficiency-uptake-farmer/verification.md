# Verification

## What this audit did

- Read the design docs listed in the prompt (`README.md` plus the non-test
  `lat.md` files relevant to the lens) and followed their source links into
  `src/farmbench/`.
- Traced each stage of the operational loop from public tool -> engine helper ->
  state mutation -> observation.
- Compared the nutrient cell path against the whole-field path line by line.

## What this audit did not do

- No test suite, no `bun run check`, no `lat check` chain (rerun rules).
- No app run, no dispatcher probe, no live model provider. Runtime behavior is
  **not re-probed**.
- No source, test, catalog, config or `lat.md` change. Only this target folder was
  written.

## Evidence limits

- "Works" means the code path exists, is reachable from a registered tool, and
  performs a real state mutation or observation. It does not mean the behavior was
  observed at runtime.
- Profit consequences are argued from the settlement wiring, not measured. A future
  runtime pass should compare a nutrient-aware and nutrient-blind fixed-seed season.
- The beta CDF implementation was reviewed for clamping and interval use, not
  numerically re-validated against a reference implementation.
