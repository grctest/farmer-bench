# Findings and fixes: realism_v1 deep detail

Ranked by severity. No runtime probe was authorized; all findings are
source-verified.

## RVF-01 (High) — `livestockDetail` run option is silently ignored

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/run-config.ts#resolveRunConfig` (line
  243) and `#resolveLivestockDetail` (line 135);
  `src/farmbench/engine/facade.ts#createRun` (lines 151-156).
- **Why:** `createRun` forwards `options.livestockDetail` into
  `resolveRunConfig`, but `resolveRunConfig` hardcodes
  `livestock: { detail: 'individual' }` and never reads the selection.
  `resolveLivestockDetail` has no caller in `src`. So `herd`/`cohort` requests
  cannot take effect through the documented option, and the "individual-detail
  herd" test is effectively the only reachable mode.
- **Exact fix:** in `resolveRunConfig`, replace line 243 with
  `livestock: { detail: resolveLivestockDetail(selection.livestockDetail) },`.
- **Regression (positive):** `createRun({ livestockDetail: 'herd' })` yields
  `state.runConfig.livestock.detail === 'herd'` and the detail tick is skipped;
  `'individual'` yields a per-head table.
- **Regression (negative):** omitting the option still yields `individual`
  (unchanged default hash for existing callers).
- **Re-verified:** `src/farmbench/engine/run-config.ts:243` (hardcoded
  `livestock: { detail: 'individual' }`), `:135` (definition only; no caller in
  `src`), `src/farmbench/engine/facade.ts:154-156` (option forwarded)
  (source-verified). Fix valid as written; note `options.runConfig` can still
  override `livestock.detail` through `mergeRunConfig` (`facade.ts:231-252`),
  so the regression test should cover both entry points.

## RVF-02 (Medium) — Prompt/doc symbols `parseRulesetId`, `STANDARD_SPATIAL`, `REALISM_SPATIAL` are gone

- **Evidence class:** source-verified.
- **File/symbol:** absent from `src`; current owners are
  `src/farmbench/engine/run-config.ts#SPATIAL_DEFAULTS` (line 89),
  `#resolveSpatialConfig` (line 119) and `#resolveRunConfig` (line 210).
- **Why:** a reader tracing the prompt's configuration checklist finds no such
  symbols. The spatial contract is now a single realism default with an
  override, not two named rulesets.
- **Exact fix:** update the prompt/design reference to name `SPATIAL_DEFAULTS`,
  `resolveSpatialConfig` and `resolveRunConfig`.
- **Regression (positive):** a reference checker resolves every named symbol.
- **Regression (negative):** a stale symbol is reported, not ignored.
- **Re-verified:** no `parseRulesetId`, `STANDARD_SPATIAL` or `REALISM_SPATIAL`
  in `src`; `SPATIAL_DEFAULTS` at `run-config.ts:89`, `resolveSpatialConfig`
  at `:119`, `resolveRunConfig` at `:210` (source-verified). Fix valid as
  written.

## RVF-03 (Medium) — `standard` ruleset is not selectable; comparability check unreachable as written

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/run-config.ts:241` hardcodes
  `rulesetId: 'realism_v1'`.
- **Why:** the prompt asks that the same seed under `standard` hash identically
  to a no-realism build. There is no `--ruleset` selector and `resolveRunConfig`
  always labels the run `realism_v1`. A no-grid path is still reachable via
  `spatial: { zonesEnabled: false, gridEnabled: false }`, but it is labelled
  realism_v1, so a true standard-vs-realism comparability assertion cannot be
  expressed through the public config.
- **Exact fix:** either reintroduce an explicit ruleset selector feeding
  `RunConfigState.rulesetId`, or restate the comparability test as
  "same seed with grid/zones disabled vs enabled under `realism_v1`".
- **Regression (positive):** a no-grid override run reproduces the legacy hash.
- **Regression (negative):** a mixed-ruleset leaderboard is rejected by
  `authorized-probe.ts#mixedRulesetRejection`.
- **Re-verified:** `src/farmbench/engine/run-config.ts:241` hardcodes
  `rulesetId: 'realism_v1'`; `mixedRulesetRejection` exists at
  `src/farmbench/engine/authorized-probe.ts:140` (source-verified). Scope note:
  the documented live gate `gridTickEnabled`
  (`src/farmbench/engine/spatial/grid-tick.ts:328-332`) keys on
  `field.gridRef && field.zones`, not on `spatial.zonesEnabled/gridEnabled`, so
  whether the spatial flags alone produce a true no-grid path is
  runtime-unprobed; the core finding (no `standard` selector) stands.

## RVF-04 (Low) — `get_grid_status` is in `tools/registry/grid.ts`, not `observability.ts`

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/grid.ts:138`.
- **Why:** the prompt lists it beside `get_zone_detail` under `observability.ts`.
- **Exact fix:** correct the reference.
- **Regression (positive):** reference resolves.
- **Regression (negative):** stale reference reported.
- **Re-verified:** `get_grid_status` at `src/farmbench/tools/registry/grid.ts:138`,
  `get_zone_detail` at `src/farmbench/tools/registry/observability.ts:1186`
  (source-verified). Fix valid as written.

## New findings (enhancement pass)

None. The configuration, zones/grid, livestock-detail and tick-order areas were
re-read around every cited symbol; the only drift is line-number staleness
(`ANIMAL_PAGE_LIMIT` at `foundation.ts:288,1056`, formerly `:259,1027`), which
does not change any stage verdict.

## Enhancement pass summary

| ID | Severity | Disposition | Reason |
| --- | --- | --- | --- |
| RVF-01 | High | Confirmed | `run-config.ts:243` ignores `selection.livestockDetail`; `resolveLivestockDetail` has no caller. |
| RVF-02 | Medium | Confirmed | `parseRulesetId`/`STANDARD_SPATIAL`/`REALISM_SPATIAL` absent; current owners as cited. |
| RVF-03 | Medium | Confirmed | `rulesetId` hardcoded at `run-config.ts:241`. |
| RVF-04 | Low | Confirmed | `get_grid_status` lives in `grid.ts:138`. |

Counts: confirmed 4, corrected 0, invalidated 0, new 0. Evidence class:
source-verified. Runtime not re-probed (seed 42, current ruleset, "standard
diversified farm", 365 days).
