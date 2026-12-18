# Forged-raster and tool-ref farmer - testing-readiness audit (re-run)

Prompt: `prompts/testing_prompts/40-forged-raster-and-tool-ref-farmer.md`
Scope: does a forged `get_grid_status` raster summary ever become settlement
authority, and does an `UNKNOWN_TOOL` reference get caught exactly once after
the registry installs its names?

Persona lens: an agent that sees only tool views. It reads `get_grid_status`,
forges the returned summary, feeds it back into a sale and a scheduler call, and
separately builds state carrying an unknown enabling-tool reference before the
registry names exist. Fixed seed `--seed 1`.

## Overall verdict

**PASS WITH ISSUES.**

- **Technical result.** The summary is a derived, read-only projection
  (`src/farmbench/tools/registry/grid.ts#liveGridSummary`). No handler in
  `src/farmbench/tools` reads `liveGrid`, `zoneMoistureMm`, `qDay` or a
  checksum from arguments; only the grid tick writes `state.gridQuality`
  (`src/farmbench/engine/spatial/grid-tick.ts:1733` and `:1861`), and
  settlement reads that persisted seam through `gridQualityFactorFor`
  (`:274`). Forged summary keys passed to `get_grid_status`, `sell_bulk_lot`
  and `activate_work_order` are rejected by the dispatcher's closed schemas
  with `VALIDATION_ERROR` (`must NOT have additional properties`). A forged
  summary cannot change price or graded yield.
- **Unknown reference.** After the live registry installs 524 provider-visible
  names, `validateRegisteredToolReference('not_a_tool')` returns
  `UNKNOWN_TOOL`, and the installed set is replaced (not appended) on reload.
  One gap remains: a persisted `NoticeState.enablingTool` accepted before the
  install is never re-validated when the observation is rebuilt after the
  reload (finding L1).
- **Economic result.** Zero economic effect from a forged summary. The only
  live-economics issue found is unrelated to forging: `sprayDepositCell` runs
  in the default grid tick and its bounded tissue damage feeds `qDay`, despite
  `lat.md` saying the kernel is advisory-only (finding M1). Up to 0.5 damage
  costs about 6.7% of `qDay`; zoned harvest does not apply grid `qDay` at all
  (finding L3).

## Authority-path documents

| # | Path | Document | Headline |
|---|---|---|---|
| 1 | Summary advisory | [01-summary-advisory.md](01-summary-advisory.md) | `get_grid_status` is a read-only projection; forged keys are rejected at the boundary. |
| 2 | Engine truth wins | [02-engine-truth-wins.md](02-engine-truth-wins.md) | Zone commits and prices read persisted state; only the tick writes `gridQuality`. |
| 3 | Advisory kernel | [03-advisory-kernel.md](03-advisory-kernel.md) | `sprayDepositCell` *is* called by the default tick and produces damage; `lat.md` says otherwise. |
| 4 | Unknown reference | [04-unknown-reference.md](04-unknown-reference.md) | `UNKNOWN_TOOL` is returned once names are installed; pre-install pass-through is documented. |
| 5 | No duplicate validation | [05-no-duplicate-validation.md](05-no-duplicate-validation.md) | The validator is pure and the installed set is single-sourced; a persisted notice reference survives reload. |

See [findings-and-fixes.md](findings-and-fixes.md) for the ranked list and
[verification.md](verification.md) for what was and was not checked.

## Finding counts

C0 H0 M1 L3 I4.

## Evidence labels

- `source-verified (file:line)` - read in this checkout.
- `committed-artifact` - a committed constant/data declaration in source.
- `runtime-probed` - executed here with Bun 1.4.5 through the play CLI or a
  scratch script under `/tmp/opencode`.
- `historical` - prior report or changelog; used only as a lead, never truth.

## Note on relocated references

The prompt names `src/farmbench/tools/registry/observability.ts` and
`observe.ts` for the grid summary. In the current tree the summary lives in
`src/farmbench/tools/registry/grid.ts#liveGridSummary`, registered by
`gridToolEntries`. `observability.ts` now only exposes grid geometry on
`get_field_status`. The concept is present, so this is a relocation, not a
stale-reference finding.
