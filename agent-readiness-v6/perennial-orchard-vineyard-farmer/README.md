# Perennial orchard / vineyard farmer — agent readiness v6

One overall verdict: **Partially functional**.

The establishment, care, status, and exit tools are exposed and reach real state/ledger mutations, but a newly established block cannot bear fruit within one 365-day season. Harvest and sale are therefore unreachable for this persona; the boundary is disclosed, deliberate, and not fixable by changing the scoring horizon in an audit.

## Technical support

**Partially functional.** All eight public block tools are registered exactly once, phase `M/A/E` (read tools `*`), provider-visible, and schema-admitted through generated fallbacks. `establishBlock`, `pruneBlock`, `thinFruit`, `recordBlockYield`, `harvestBlock`, `sellPerennialFruitLot`, and `removeBlock` are live engine functions with dispatcher handlers. The juvenile gate in `src/farmbench/engine/perennial-blocks.ts#harvestBlock` rejects every harvest of a block established in the same run.

## Economic result

**Not verifiable within one season.** `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` gives bearing ages of 4 (apple), 3 (grape), 3 (peach), and 5 (cherry) years, so `age < bearingAgeYears` holds for all four after one year. `get_perennial_profiles` publishes `noMonetizationPath: bearingAgeYears > 1`. NAV carries the full structure basis via `perennialBlockValueCents`, and `removeBlock` returns that basis as salvage cash, so exit is basis-neutral; no harvest revenue is realizable. No runtime/provider run was executed; no fixed-seed profitability claim is made.

## Scope

Persona: a new apple/grape/peach/cherry block only. Annual row crops, livestock, bees, greenhouses are out of scope. Home life and succession are out of scope. Seed 1 (illustrative header only, not executed), `standard` ruleset, default opening, 365-day horizon.

## Method and evidence labels

Source-first current-tree tracing of `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs` → `invokeTool` → handler → engine mutation → observation → ledger/NAV → invariants. Labels used: **source-verified** (current source), **committed-artifact** (README/CHANGELOG statements), **historical** (prior audits used only as leads). No claim is **runtime-probed**.

## Severity counts

Critical 0, High 1, Medium 1, Low 0.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Establishment | [stage-2-establishment.md](stage-2-establishment.md) | Fully functional |
| 3 Annual care | [stage-3-annual-care.md](stage-3-annual-care.md) | Fully functional |
| 4 Yield path | [stage-4-yield-path.md](stage-4-yield-path.md) | Partially functional |
| 5 Monetization | [stage-5-monetization.md](stage-5-monetization.md) | Not functional |
| 6 Exit | [stage-6-exit.md](stage-6-exit.md) | Fully functional |
| 7 Profit and boundary | [stage-7-profit-and-boundary.md](stage-7-profit-and-boundary.md) | Not functional |

## Top open issues

- **F17-01 (High):** every published bearing age exceeds the one-year horizon, so the advertised harvest/sale path cannot run for a new block.
- **F17-02 (Medium):** caller-supplied `record_block_yield` scores enter `yieldHistory`, which `perennialBlockFactor` later reads for biennial adjustment.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
