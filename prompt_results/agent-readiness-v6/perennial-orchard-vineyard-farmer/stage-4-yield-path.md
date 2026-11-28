# Stage 4 — Yield path

Stage verdict: **Fully functional by source**. Evidence: **source-verified** (F17-02 fixed; yieldScore validation newly fixed).

## Scope

`record_block_yield` versus `harvest_perennial_block`; bounded annual history, duplicate-year rejection, juvenile gate, quality factors and whether caller-entered yield can create value without a live producer.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | yield/harvest tools registered once. | source-verified |
| Reachable | Block presence; open window; bearing age. | source-verified |
| Executed | `recordBlockYield` writes advisory history; `harvestBlock` mints a real lot. | source-verified |
| Effective | Advisory observations never consume the real harvest record or biennial mean (F17-02). | source-verified |
| Observable/recoverable | Duplicate-year and invalid-score rejections specific (NEW: `PRECONDITION_FAILED`). | source-verified |
| Settled/durable | Bounded history; `assertExpansionState`. | source-verified |
| Repeatable/economical | `record_block_yield` now validates `yieldScore` in [0,1] (registry:387-397, `d65e9624`). | source-verified |

## Complete trace

- **Public tool / action and schema:** `record_block_yield` (`fieldId`, `yieldScore`), `harvest_perennial_block`.
- **Registration and availability predicate:** `perennialBlockToolEntries`; block and bearing gate.
- **Handler:** `recordBlockYield:454` marks caller observations `advisory: true`; registry rejects non-finite/out-of-range `yieldScore` at 387-397.
- **Engine mutation:** Advisory history stored; `perennialBlockFactor:729` filters `entry.advisory !== true`.
- **Scheduler / Night caller:** None; advisory read only.
- **Persisted state and invariants:** Bounded annual history; duplicate-year rejection.
- **Observation / alert:** `get_perennial_status` shows years-to-bearing; invalid score gives specific code.
- **Ledger / NAV / settlement:** Advisory yield has no direct cash; only real harvest mints lots.

Exact source symbols: src/farmbench/engine/perennial-blocks.ts#recordBlockYield:454 / #harvestBlock:477 / #perennialBlockFactor:729; src/farmbench/tools/registry/perennial-blocks.ts:387-397.

## Positive path

Record an advisory yield with valid score in [0,1]; assert it never changes biennial bearing and no duplicate-year entry.

## Negative / guard path

Pass `yieldScore` outside [0,1]; assert `PRECONDITION_FAILED` with unchanged block state (newly fixed this run).

## Findings raised in this stage

None (F17-02 fixed; new yieldScore fix re-verified). See `findings-and-fixes.md`.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`, whose only change here was yieldScore validation). No dispatcher, `bun test`, CLI or live provider run; runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).
