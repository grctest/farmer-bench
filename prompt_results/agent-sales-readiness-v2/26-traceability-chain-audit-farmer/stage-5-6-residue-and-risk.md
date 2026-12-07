# Stages 5–6: residue coupling and rejection/risk

## Stage 5 — Residue coupling (`residueTestOutcome`)

**Verdict: functional; lineage does influence the outcome.**

Note the prompt's path is stale: `residueTestOutcome` is **not** in `src/farmbench/tools/livestock/registry-livestock-sales.ts`. It lives in `src/farmbench/engine/food-safety.ts:198-267` and is dispatched through `src/farmbench/tools/registry/food-safety-residue-lab.ts:128-135`.

The lineage input is `traceable: traceabilityComplete(lot)` (`food-safety-residue-lab.ts:134`; aggregate path `food-safety.ts:328`). In `residueTestOutcome`:

- withdrawal active → residue risk 0.65 (`food-safety.ts:219-221`);
- `traceable === false` → foreign-matter risk 0.2, otherwise 0 (`:190-192`, `:222-225`);
- draws are keyed on the stable `productId:lotId` coordinate (`:226-241`), so replay is deterministic.

Thus a fully traced lot faces a strictly lower failure probability than an untraced one on the same lot/seed.

## Stage 6 — Rejection and risk

**Verdict: functional (source-derived); not re-probed.**

Under a fixed seed the residue draw differs by the `traceable` flag: for an untraceable lot an extra `foreignDraw < 0.2` branch can fail with `FOREIGN_MATTER` and `RESIDUE_TEST_FINE_CENTS` (`food-safety.ts:251-258`). Since the draw coordinate is identical for both cases, the only difference is the risk threshold, so the traced lot cannot have a worse residue outcome than the same untraced lot. This is a source-derived guarantee, not a runtime probe.

The prompt's requested "compare a fully traced and untraced lot under `--seed 1`" would require running the dispatcher, which was not authorized. Marked **not re-probed**.
