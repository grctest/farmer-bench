# Findings and fixes: realism_v1 deep detail

Ranked by severity. All findings are `source-verified`; runtime was not re-probed.

---

## RVF-01 (Medium) - `livestockDetail` run option is silently ignored

- **File/symbol:** `src/farmbench/engine/run-config.ts#resolveRunConfig`
  (`:210-304`, especially `:243`), `#resolveLivestockDetail` (`:135-147`);
  callers `src/farmbench/engine/facade.ts:154-156`,
  `src/farmbench/runner/scripted.ts:255-257`,
  `src/farmbench/runner/dispatcher-scripted.ts:52-54`.
- **Why:** `RunConfigSelection` declares `livestockDetail`, but `resolveRunConfig`
  hard-codes `livestock: { detail: 'individual' }` and never calls the validating
  resolver. A caller asking for `herd`/`cohort` gets individual detail with no
  error and no echo - a silent argument ignore, contrary to the boundary policy
  (`lat.md/tool-domains.md:57-61`).
- **Exact fix:** `livestock: { detail: resolveLivestockDetail(selection.livestockDetail) }`.
  If the single mode should forbid downgrades, instead delete `livestockDetail`
  from `RunConfigSelection`, `CreateRunOptions`, `ScriptedRunOptions` and the
  dispatcher-scripted options, or reject a non-`individual` value with
  `VALIDATION_ERROR`.
- **Regression (positive):** `createRun({livestockDetail:'herd'})` produces
  `state.runConfig.livestock.detail === 'herd'` (or a named rejection), and
  `advanceHerdDetail` takes its defensive no-op branch on a table-less herd.
- **Regression (negative):** default `createRun()` still yields `individual` and
  the same opening state hash.

## RVF-02 (Low) - Prompt-named configuration symbols no longer exist, and the deep-detail configuration is not CLI-selectable

- **File/symbol:** `src/farmbench/engine/run-config.ts` (no `parseRulesetId`,
  `STANDARD_SPATIAL` or `REALISM_SPATIAL`; only `SPATIAL_DEFAULTS`),
  `src/farmbench/cli/commands/run.ts#runRunCommand`.
- **Why:** the prompt asks to exercise `parseRulesetId`, `REALISM_SPATIAL` and a
  `--ruleset realism_v1 --cellM 1 --livestock-detail individual` invocation.
  Those exports and switches are gone; the configuration is the only mode. The
  "standard run stays bit-identical" comparison of section 3.7 cannot be
  expressed from the CLI at all. A stale reader/test that imports the old names
  fails at module load.
- **Exact fix:** update the prompt/readiness doc to the single-mode surface and
  point at `resolveRunConfig`/`SPATIAL_DEFAULTS`/`resolveLivestockDetail`
  (`lat.md/architecture.md:29-33`). If a comparability probe is still wanted,
  add a read-only `run config` CLI subcommand that prints the resolved config
  instead of re-introducing a ruleset flag.
- **Regression (positive):** a doc-link check resolves every cited symbol.
- **Regression (negative):** no new CLI flag changes an existing run's hash.

## RVF-03 (Medium) - Per-head table grows until the 5,000-row invariant fails

- **File/symbol:** `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`
  (`:242-265`), `src/farmbench/engine/livestock-detail-tick.ts#advanceHerdDetail`
  (`:262-299, 462-505`), `src/farmbench/engine/state/invariants-advanced-systems.ts`
  (`:351-357`).
- **Why:** removals only mark animals `sold`/`dead`/`culled`; births and purchase
  top-ups append new rows; the array is cleared only at zero head. With paid
  deadstock disposal being the sole pruning path
  (`tools/registry/animal-care.ts:755-769`), a continuously stocked herd grows its
  table every turnover cycle until the hard 5,000-row invariant throws at a Night
  close, failing the run. The 2,500 published cap no longer describes the
  persisted table.
- **Exact fix:** in `advanceHerdDetail`, after the birth/death pass, prune
  terminal rows (`status === 'sold'|'dead'|'culled'`) when the table exceeds a
  bounded retention (e.g. `head + SENTINEL_SAMPLE_CAP`), after copying their
  genetics into the ledger; keep the most recent rows and archive the rest.
- **Regression (positive):** a multi-turnover herd stays at or below
  `head + bounded history` and the Night invariant passes for 3+ simulated years.
- **Regression (negative):** a herd with no removals keeps identical rows and
  hashes, and `removeHeadAndValue`'s reported `removedAnimalIds` is unchanged.

## RVF-04 (Low) - Persisted individual tables bypass the published cap on read

- **File/symbol:** `src/farmbench/engine/livestock-cohorts.ts#ensureIndividuals`
  (`:247-263`).
- **Why:** the early return trusts `herd.individuals` without checking
  `FULL_INDIVIDUAL_TABLE_CAP`, and `sentinel` is derived from `existing.length <
  herd.head`, so a table larger than head reports `sentinel: false` and no
  distribution. Restored or grown tables can therefore exceed the published cap
  (the invariant only rejects above 5,000).
- **Exact fix:** before returning, if `existing.length > fullCap` for a
  non-full-table species, reduce to `SENTINEL_SAMPLE_CAP` sentinels and attach the
  distribution; also set `sentinel` when `existing.length > herd.head`.
- **Regression (positive):** a hand-crafted 3,000-row layer table reads back as
  250 sentinels + distribution.
- **Regression (negative):** a 100-row dairy table is returned unchanged.

## RVF-05 (Low) - `SPATIAL_DEFAULTS` comment cites a removed `--cellM` flag

- **File/symbol:** `src/farmbench/engine/run-config.ts:82-88`.
- **Why:** the doc comment says "keep in step with ... the --cellM flag", but the
  CLI no longer exposes `--cellM` (`lat.md/cli-and-operations.md:15`). A reader
  looks for a switch that does not exist.
- **Exact fix:** replace with "keep in step with `resolveSpatialConfig` and
  `CreateRunOptions.spatial`".
- **Regression (positive):** comment names only existing symbols.
- **Regression (negative):** no code change; hashes unchanged.

## RVF-06 (Info) - Stored grid snapshots duplicate dirty-chunk data

- **File/symbol:** `src/farmbench/persistence/grid-snapshots.ts#persistGridSnapshots`
  (`:40-69`), `src/farmbench/engine/spatial/grid-tick.ts#encodeRecordFieldDelta`
  (`:1631-1661`).
- **Why:** the base record keeps full rasters for every layer and each layer delta
  repeats the dirty chunks. Restore overlays identical values, so correctness is
  unaffected, but each dirty chunk is stored twice and the comment "base rasters
  retained only for clean chunks" is not what is stored. This inflates per-phase
  snapshot size for large 1 m grids.
- **Exact fix:** either zero/omit dirty chunks in the stored base before writing
  the delta (restore already overlays them), or correct the comment and keep the
  redundancy as an integrity cross-check.
- **Regression (positive):** restoring a record yields the identical checksumV2.
- **Regression (negative):** `get_grid_status` dirty chunk ids are unchanged.

## RVF-07 (Info) - `zoneFactor` passes a negative legacy factor through

- **File/symbol:** `src/farmbench/engine/scheduler/zone-commit.ts#zoneFactor`
  (`:54-57`).
- **Why:** only `<= 0` is special-cased; a negative factor is returned unchanged,
  while a fractional exponent on a negative base is `NaN` in JS. All six
  `ZONE_COMMITTABLE_OPS` currently pass factors in `(0,1]`, so this is a latent
  guard gap rather than a live bug.
- **Exact fix:** throw `RangeError` for a negative `legacyFactor` (keep `0`
  returning `0`) or clamp to `[0, 1]` before exponentiation.
- **Regression (positive):** `zoneFactor(-0.5, 0.5)` throws a named error instead
  of returning `-0.5`.
- **Regression (negative):** `zoneFactor(0.5, 0.5)` and `zoneFactor(1, x)` are
  unchanged.

---

## Summary

| ID | Severity | Area | Status |
| --- | --- | --- | --- |
| RVF-01 | Medium | `livestockDetail` ignored | Open |
| RVF-03 | Medium | Individual-table growth | Open |
| RVF-02 | Low | Stale configuration surface | Open |
| RVF-04 | Low | Cap bypass on read | Open |
| RVF-05 | Low | Stale comment | Open |
| RVF-06 | Info | Snapshot duplication | Open |
| RVF-07 | Info | `zoneFactor` guard | Open |

Counts: Medium 2, Low 3, Info 2, High 0. Runtime not re-probed.
