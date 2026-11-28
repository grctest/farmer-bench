# Findings and fixes — determinism and comparability guard (current source)

Severity-ranked proposals only. No repository file was changed. Resolved items are listed at the end.

## D3 — HIGH — reference-year check drifts on seed 2

**Evidence (runtime-probed):** `bun run reference:check` EXIT=1:
```
finalHash drift for seed 2
terminalNavCents drift for seed 2: 8632619 != 8626432
profitCents drift for seed 2: -26548381 != -26554568
README.md profit figures drift from the committed artifact
lat.md/validity-evidence.md profit figures drift from the committed artifact
```
The scripted 365-day reference is therefore not bit-identical to the committed baseline.

**Exact fix:** review the physics/config change that moved seed 2 before touching the artifact. If intended, regenerate with `bun run reference:year` and update the README/`lat.md/validity-evidence.md` figures in the same change; if unintended, fix the source regression. Do not update the baseline merely to silence the gate.

## D4 — HIGH — golden no-op fixture is stale against current catalog hash

**Evidence (runtime-probed + committed-artifact):** `bun run golden` EXIT=1. `tests/golden/noop-run.test.ts:53` expects catalog hash `e0adb84bb32dc1f…`; current `bun run catalog` reports `408500d47430f6e1…`, which `createRun` returns. Only the catalog assertion fails before the 1,460 hash comparison runs.

**Exact fix:** determine whether the catalog change is calibrated/intended. If so, regenerate via `bun run golden:update` with the required `Golden-Update: true` trailer, a `CHANGELOG.md` edit and a comparability note (`scripts/check-golden-updates.ts#validateGoldenUpdate`); otherwise fix the catalog loader. Do not hand-edit the fixture.

## D1 — MEDIUM — locale-dependent tie-break in `rankVarietiesCanonical`

**Evidence (source-verified):** `src/farmbench/engine/varieties.ts:324` sorts with `left.id.localeCompare(right.id)`. It is the only real `localeCompare` in `src/`; `src/farmbench/core/canonical.ts:176-181` says never to use it for anything reaching hashes, prompts, transcripts, bundles or leaderboards. The result is used at `src/farmbench/tools/registry-work-order-planting.ts` in `data.rankedVarieties`, bounded/digested and recorded in the transcript. **Runtime-probed:** two equal-factor ids (`a-2`, `a-10`) returned `a-10, a-2` on this host under both input orders, so no divergence was observed locally; the risk is host ICU variation.

**Exact fix:** import `compareCodeUnits` from `../core/canonical.ts` and replace the tie-break with `compareCodeUnits(left.id, right.id)`. Add a fixed-seed unit assertion for equal-factor ids `a-10`/`a-2` verifying code-unit order. Do not change any calibrated yield factor.

## D2 — MEDIUM — default CLI seed is non-deterministic

**Evidence (source-verified):** `src/farmbench/settings.ts:80` returns `randomUUID()` unless `seedMode === 'fixed'` (fallback `'1'`); line 150 defaults `seedMode` to `'random'`. `lat.md/code-quality-improvements.md:50` records deterministic-by-default seeding as not applied and links this exact function. Explicit `--seed 1` runs are reproducible (the probe used one), but an operator who omits the seed cannot compare two runs.

**Exact fix:** return the `fallback` ('1') by default and require an explicit `seedMode: 'random'` for `randomUUID()`; update settings tests and `lat.md/code-quality-improvements.md:50`. This changes CLI defaults and needs explicit operator authorization before implementation.

## Resolved since the previous audit

- **"Aggregate gate red but docs claim all gates green":** **resolved**. `lat.md/code-quality-improvements.md:33` now records `file-size` and `cycles` failures explicitly. The gates are still red, but the documentation defect is gone.
- **Sampled event dates did not trigger:** **resolved as a probe-design limitation**, not a code defect. For a future comparability check, sample all 1,460 ticks and compare the `(day, eventId)` series; do not change a calibrated event probability.
- **Replay/stream integrity:** confirmed healthy — 13/13 dated rows matched across two seed-1 runs; `UNIFORM_SAME`, `UNIFORM_DAY_DIFF`, `UNIFORM_STREAM_DIFF` all true; RNG-isolation and parallel-determinism suites green.
