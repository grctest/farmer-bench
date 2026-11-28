# Stage 1 — Ruleset parity

Verdict: structurally enforced; not gated. Evidence: source-verified.

`lat.md/engine-support.md#Zones and spatial readers` and `lat.md/runner-internals.md#Concurrency and commit helpers` describe zones/grid and sharded versus inline night-close. `src/farmbench/engine/run-config.ts#resolveRunConfig` disables zones/grid for the `standard` ruleset, so `standard` cannot inherit a realism knob by construction. `realism_v1` opts them in.

No script compares `standard` canonical hash or opening/final NAV across the spatial option, and `ValidityEvidence` has no parity field; the guarantee is therefore structural rather than continuously proven (R17-F2). A fixed-seed probe with `--ruleset standard` was not run for this lens (no live model authorization); no runtime success is claimed.
