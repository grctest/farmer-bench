# Stage 7 — Profit

**Question:** does a fixed-seed 365-day year make work windows consequential, or are they cosmetic?

## Source-verified mechanics with a NAV consequence

- Refusing/accepting spray and harvest work orders changes crop operations, which change yield and lot value; smoke can also taint honey through `src/farmbench/engine/bees.ts` (`smokeIndex >= SMOKE_TAINT_ONSET_INDEX` → `smokeTaintPct`), so the smoke flag is not purely advisory.
- Lightning holds paused outdoor orders (`carry-over.ts:535-553`), which defers or cancels work and therefore can change realized yield. These are real state mutations, not notices.

## Evidence limitation (important)

- The published "priced counterfactual" for this exact persona is `cropLens('smoke-lightning-work-window-farmer', 'growing crops yield', 160, 70, ['open-window','window-lost'])` at `src/farmbench/runner/lifecycle-drivers-environmental.ts:785-791`.
- `cropLens` → `lensSpec` → `cropTransform` is a **declarative opening-state patch of yield potential** (`lifecycle-drivers-environmental.ts:441-455,224-229`); `environmentalLensCounterfactual` simply computes `computeNav` of the two patched states (`:120-136`). It does **not** run a 365-day season in which smoke/lightning flags close windows.
- Therefore the lens proves that a *yield delta* prices into NAV; it does **not** prove that the work-window gate produces that delta. A "pass" must not be quoted as end-to-end evidence of this tech tree.
- `README.md` already states the shipped scripted driver is a deterministic regression driver and unprofitable on seeds 1–3, and that the benchmark is partial. No fixed-seed profitable work-window playthrough is published.

## Runtime status

**Runtime-probed: none.** `bun` is not available in this shell, so no seed-1 run, no counterfactual execution and no dispatcher call was performed. All statements above are source-verified code traces.

**Verdict:** mechanically consequential (orders gated, work deferred, honey taint), but **end-to-end profit impact is unproven** by the published evidence.
