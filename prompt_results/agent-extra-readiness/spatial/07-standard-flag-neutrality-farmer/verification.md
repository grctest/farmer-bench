# Verification

## What was verified

- `SPATIAL_DEFAULTS` is the single spatial config and `resolveSpatialConfig` is idempotent for
  `{}`/`undefined`.
- `resolveRunConfig` always resolves `realism_v1`; no ruleset switch exists.
- `CANONICAL_SYSTEM_ORDER` is fixed and `runTick` throws on a divergent system set.
- `gridTickEnabled` gates raster allocation by data presence and returns state by reference
  when off.

## What was not verified

- No 365-day seeded run was executed: **runtime not re-probed**.
- Hash equality across "explicit" vs "implicit" flags could not be measured because no such
  flag exists.

## Queries used

- `rg "STANDARD_SPATIAL|REALISM_SPATIAL|parseRulesetId|standardSystemNames|rulesetId" src/farmbench`
- `rg "CANONICAL_SYSTEM_ORDER" src/farmbench`
- `rg "cellM|spatial:" src/farmbench`
- `rg "Rulesets and comparability|ruleset|realism_v1|standard" lat.md/architecture.md`

## Evidence summary

- source-verified: 2 findings
- committed-artifact: 0
- runtime-probed: 0
- historical: 1 (earlier different-hash-same-NAV observation, not reproducible here)

## Fixed setup

seed 42, ruleset `realism_v1`, "standard diversified farm", 365 days.

## Enhancement pass

Re-verified against current source (read/grep only; no bash, no bun test, no harness, no lat
CLI, no dispatcher probe):

- SN-01: `STANDARD_SPATIAL`, `REALISM_SPATIAL` and `parseRulesetId` are still absent from
  `src/farmbench`; `SPATIAL_DEFAULTS` is run-config.ts:89, `resolveSpatialConfig` :119,
  `rulesetId: 'realism_v1'` :241. Confirmed.
- SN-02: `RunConfigSelection` (run-config.ts:23) still has no ruleset switch;
  `CANONICAL_SYSTEM_ORDER` is tick.ts:33-50 and `assertSameSystemSet` tick.ts:127-141.
  Confirmed.
- Corrected claim: `gridTickEnabled` (grid-tick.ts:328-332) is pure data presence
  (`gridRef !== undefined && zones !== undefined`); it has no `standard` branch, contrary to
  `lat.md/spatial-realism.md:5` and the original README/stage 5. Added NEW-01 (Low).
- Also re-checked: `resolveSpatialConfig` merges `{}` identically to `undefined` and only
  range-checks `cellM` (run-config.ts:119-131); `resolveRunConfig` calls it at :214;
  `applyGridTickToState` returns early at grid-tick.ts:1067; facade.ts:151-196 forwards
  `options.spatial` and stamps `cellM`.

Could not re-verify: hash equality across explicit/implicit standard flags (no such flag
exists), and any 365-day seeded run - **runtime not re-probed** (no dispatcher probe
authorized).

Queries used in this pass: `rg "STANDARD_SPATIAL|REALISM_SPATIAL|parseRulesetId|standardSystemNames|SPATIAL_DEFAULTS" src/farmbench`,
`rg "gridTickEnabled|rulesetId" src/farmbench`,
`rg "interface RunConfigSelection|spatial\?:|ruleset" src/farmbench/engine/run-config.ts`,
`rg "gridEnabled: false|zonesEnabled: false" --include *.ts`, plus reads of
`run-config.ts:70-229,228-277`, `tick.ts:1-150`, `grid-tick.ts:320-344`,
`facade.ts:140-199`, `invariants-advanced-systems.ts:395-424`,
`lat.md/{spatial-realism,architecture}.md`.

Evidence-class summary for this pass: source-verified 3 findings (2 confirmed + 1 new);
committed-artifact 0; runtime-probed 0; historical 0. One stage document
(stage-05-physics-gating.md) was edited because its material claim about the `standard`
branch was demonstrably wrong; the other stages still matched source.
