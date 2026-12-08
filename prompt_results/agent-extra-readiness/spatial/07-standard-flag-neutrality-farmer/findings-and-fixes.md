# Findings and fixes

Ranked. The lens is inapplicable to the current single-mode architecture, so the findings are
about stale references, not broken physics.

## SN-01 (Medium) — Cited standard/realism symbols no longer exist

- Evidence class: source-verified.
- File/symbol: `STANDARD_SPATIAL`, `REALISM_SPATIAL`, `parseRulesetId` (cited by the audit
  prompt and by authority docs) are absent from
  `src/farmbench/engine/run-config.ts`. Current owners are
  `src/farmbench/engine/run-config.ts#SPATIAL_DEFAULTS` (`:89`) and
  `#resolveSpatialConfig` (`:119`); the sole ruleset is `realism_v1`
  (`run-config.ts:241`). `lat.md/architecture.md:29` already states the single-mode design.
- Why: an agent or auditor following the old symbols reaches dead references and may believe a
  standard/realism toggle exists. `authority-map.ts`/capability evidence can also report the
  old symbol as unwired.
- Fix: update the prompt/authority references to `SPATIAL_DEFAULTS` and
  `resolveSpatialConfig`, and document that ruleset selection was removed. If a compatibility
  alias is desired, add a deprecated re-export rather than a second constant.
- Regression scenario:
  - Positive: `resolveSpatialConfig({})` deep-equals `SPATIAL_DEFAULTS` and
    `resolveRunConfig(cat).rulesetId === 'realism_v1'`.
  - Negative: searching for `STANDARD_SPATIAL` finds no production symbol, so a test asserting
    its neutrality cannot compile.

Re-verified: `rg "STANDARD_SPATIAL|REALISM_SPATIAL|parseRulesetId"` over
`src/farmbench` still has no matches; `SPATIAL_DEFAULTS` is still at run-config.ts:89,
`resolveSpatialConfig` at :119, and `rulesetId: 'realism_v1'` at :241 (source-verified).

## SN-02 (Low) — No explicit standard flag exists to exercise hash neutrality

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/run-config.ts#RunConfigSelection` (`:23`),
  `#resolveRunConfig` (`:210`).
- Why: the prompt asks whether a flag alone changes the hash. With no flag, the question is
  vacuous; the invariant is instead carried by the fixed system set and the exact-set check
  (`engine/tick.ts:127`).
- Fix: none required if single-mode is intended. If a flag is reintroduced, add a test that
  resolves implicit vs explicit and asserts identical state hash.
- Regression scenario:
  - Positive: implicit and explicit-standard runs of the same seed produce the same hash.
  - Negative: a flag that toggles `cellM` changes the hash, proving the test is sensitive.

Re-verified: run-config.ts:23-24 still declares `RunConfigSelection` with only an optional
`spatial` override (plus non-ruleset options) and resolveRunConfig still forces
`rulesetId: 'realism_v1'` at :241; tick.ts:127-141 still throws on set divergence
(source-verified).

## New findings (enhancement pass)

### NEW-01 (Low) - `gridTickEnabled` no longer has the documented `standard` branch

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/spatial/grid-tick.ts#gridTickEnabled` (`:328-332`),
  claim repeated at `lat.md/spatial-realism.md:5` and in this report's README/stage 5.
- Why: the current gate is
  `state.fields.some((field) => field.gridRef !== undefined && field.zones !== undefined)`.
  There is no ruleset, difficulty or `standard` check. The doc's "returns false for
  `standard`" describes a removed mode and can make an auditor believe standard runs are
  explicitly protected from raster allocation when the only protection is the opening state
  not carrying a grid ref/zones. Because the sole ruleset is `realism_v1` the practical risk
  is low, but the claim is stale and unverifiable.
- Fix: update `lat.md/spatial-realism.md:5` (and the report line) to say the gate is data
  presence only; if an explicit guard is still desired, add
  `if (state.runConfig?.rulesetId === 'standard') return false` - but with one ruleset that
  would be dead code, so prefer the doc fix.
- Regression scenario:
  - Positive: a state whose field has both `gridRef` and `zones` returns true regardless of
    ruleset id or difficulty; a state missing either returns false.
  - Negative: a test asserting a `standard` ruleset returns false cannot compile/pass because
    no such ruleset value is accepted (`run-manifest.ts:105` admits only `realism_v1`).

## Enhancement pass summary

- SN-01: Confirmed (Medium kept; source-verified). Fix valid as written.
- SN-02: Confirmed (Low kept; source-verified). Fix valid as written.
- Corrected: 0 findings; 1 material claim corrected (gridTickEnabled "standard" branch) in
  README and stage 5.
- Invalidated: 0. Superseded: 0. Needs-runtime: 0.
- New: NEW-01 (Low).
- Runtime: not re-probed (no dispatcher probe authorized; fixed setup seed 42, current
  ruleset, "standard diversified farm", 365 days).
