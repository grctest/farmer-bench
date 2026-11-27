# Stage 3 — Annual care

Stage verdict: **Fully functional by source**.

## Scope

`prune_perennial_block`, `thin_perennial_fruit`; wrap-around windows, once-per-year stamps, cash costs, crop-load bounds, missed-window alerts, retry.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `prune_perennial_block`, `thin_perennial_fruit`; wrap-around windows, once-per-year stamps, cash costs, crop-load bounds, missed-window alerts, retry. | source-verified |
| Reachable | Both tools registered once in perennial-blocks.ts registry (field_work domain, M/A/E). | source-verified |
| Executed | Aliases normalize `crop_load_pct`; windows wrap year boundaries via published start/end days. | source-verified |
| Effective | `pruneBlock`/`thinFruit` charge from profile cost, stamp `lastPruneYearIndex`/thin year, and bound `cropLoadPct`. | source-verified |
| Observable/recoverable | Overdue care and next-window dates appear in observations/alerts. | source-verified |
| Settled/durable | Care costs post once per year to ledger/cash. | source-verified |
| Repeatable/economical | Prune and thin inside a wrap-around window; assert quality factor rises and stamps persist. / Repeat prune in the same year or thin beyond crop-load bounds; assert a rejection with no second charge. | source-verified |

## Complete trace

- **Public tool / action and schema:** `prune_perennial_block`, `thin_perennial_fruit`; wrap-around windows, once-per-year stamps, cash costs, crop-load bounds, missed-window alerts, retry.
- **Registration and availability predicate:** Both tools registered once in perennial-blocks.ts registry (field_work domain, M/A/E).
- **Handler:** Aliases normalize `crop_load_pct`; windows wrap year boundaries via published start/end days.
- **Engine mutation:** `pruneBlock`/`thinFruit` charge from profile cost, stamp `lastPruneYearIndex`/thin year, and bound `cropLoadPct`.
- **Scheduler / Night caller:** No Night dependency; `perennialBlockAlerts` computes next-open-year and overdue care.
- **Persisted state and invariants:** Annual stamps persist on the block and pass invariants.
- **Observation / alert:** Overdue care and next-window dates appear in observations/alerts.
- **Ledger / NAV / settlement:** Care costs post once per year to ledger/cash.

Exact source symbols: src/farmbench/engine/perennial-blocks.ts#pruneBlock; src/farmbench/engine/perennial-blocks.ts#thinFruit; src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts.

## Positive path

Prune and thin inside a wrap-around window; assert quality factor rises and stamps persist.

## Negative / guard path

Repeat prune in the same year or thin beyond crop-load bounds; assert a rejection with no second charge.

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
