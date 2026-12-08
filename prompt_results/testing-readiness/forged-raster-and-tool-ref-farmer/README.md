# The forged-raster and tool-ref farmer

Authority audit: the agent feeds a forged `get_grid_status` summary into a settlement path and injects an unknown tool reference before the registry is installed. Settlement from engine truth and a caught unknown reference are successful outcomes; a forged summary that changes price or a silently accepted reference is a finding.

Prompt: `prompts/testing_prompts/40-forged-raster-and-tool-ref-farmer.md`. Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime was **not re-probed**.

## Overall verdict

**Partially functional.**

- **Technical result.** `get_grid_status` is a read-only view: it returns the unchanged state and never feeds settlement. Zone commits and sales read persisted order/field/lot state, so an altered raster summary cannot change price or graded yield. Unknown tool references are rejected once the registry installs its names.
- **Economic result.** The advisory-kernel expectation fails: `sprayDepositCell` is called on the live grid path and writes tissue damage, contrary to the design doc that says no live engine system calls it. The pre-install pass-through is documented but means a bare constructed state can carry an unknown reference until session boot validates it.

## Stage index

| File | Authority path | Verdict |
| --- | --- | --- |
| [stage-1-summary-advisory.md](stage-1-summary-advisory.md) | Summary is advisory | Fully functional |
| [stage-2-engine-truth.md](stage-2-engine-truth.md) | Engine truth wins | Fully functional |
| [stage-3-advisory-kernel.md](stage-3-advisory-kernel.md) | Advisory kernel | Not functional |
| [stage-4-unknown-reference.md](stage-4-unknown-reference.md) | Unknown reference | Fully functional |
| [stage-5-no-duplicate-validation.md](stage-5-no-duplicate-validation.md) | No duplicate validation | Fully functional |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings | 1 Medium, 1 Low |
| [verification.md](verification.md) | What was and was not verified | — |

## Enhancement pass

Verdict unchanged (Partially functional). Re-verified against current source: H1 confirmed live at `grid-tick.ts:785-794` but re-graded High -> Medium (the live wiring is documented as intended in `lat.md/crops.md:21` and `authority-map.ts`; the outlier is `lat.md/spatial-internals.md:13`); L1 confirmed. One new Low (stale authority-map line reference). Counts: confirmed 1, corrected 1, invalidated 0, new 1. Runtime not re-probed.
