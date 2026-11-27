# Stage 4 — Yield path

Stage verdict: **Fully functional by source**.

## Scope

`record_block_yield` vs `harvest_perennial_block`; bounded history, duplicate-year rejection, juvenile gate, quality factors, caller-yield economics.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `record_block_yield` vs `harvest_perennial_block`; bounded history, duplicate-year rejection, juvenile gate, quality factors, caller-yield economics. | source-verified |
| Reachable | Both tools registered once; `record_block_yield` explicitly advertises advisory-only behavior. | source-verified |
| Executed | Caller `yieldScore` is tagged advisory and cannot consume the real harvest record. | source-verified |
| Effective | `recordBlockYield` writes a bounded `advisory: true` entry; `perennialBlockFactor` excludes advisory entries from the biennial mean. | source-verified |
| Observable/recoverable | Status/observation reports years-to-bearing and advisory history. | source-verified |
| Settled/durable | Advisory yield creates no inventory or cash; real harvest does. | source-verified |
| Repeatable/economical | Harvest a bearing block; assert history gains one non-advisory record and the next-year factor uses it. / Write a huge advisory `yieldScore` on a juvenile block; assert `perennialBlockFactor` is unchanged and no lot/cash appears. | source-verified |

## Complete trace

- **Public tool / action and schema:** `record_block_yield` vs `harvest_perennial_block`; bounded history, duplicate-year rejection, juvenile gate, quality factors, caller-yield economics.
- **Registration and availability predicate:** Both tools registered once; `record_block_yield` explicitly advertises advisory-only behavior.
- **Handler:** Caller `yieldScore` is tagged advisory and cannot consume the real harvest record.
- **Engine mutation:** `recordBlockYield` writes a bounded `advisory: true` entry; `perennialBlockFactor` excludes advisory entries from the biennial mean.
- **Scheduler / Night caller:** No Night dependency; history is bounded by `MAX_BLOCK_YIELD_HISTORY`.
- **Persisted state and invariants:** `PerennialBlockState.yieldHistory` persists and passes invariants.
- **Observation / alert:** Status/observation reports years-to-bearing and advisory history.
- **Ledger / NAV / settlement:** Advisory yield creates no inventory or cash; real harvest does.

Exact source symbols: src/farmbench/engine/perennial-blocks.ts#recordBlockYield; src/farmbench/engine/perennial-blocks.ts#harvestBlock; src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor.

## Positive path

Harvest a bearing block; assert history gains one non-advisory record and the next-year factor uses it.

## Negative / guard path

Write a huge advisory `yieldScore` on a juvenile block; assert `perennialBlockFactor` is unchanged and no lot/cash appears.

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
