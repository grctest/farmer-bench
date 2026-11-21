# Stage 1 — Orientation

Intent: before committing to capital-intensive lines, the agent must be able to see its farm, capital, obligations, and available levers. The design docs describe read tools grounded in `buildObservation`, the ledger, and the payable wall ([tools](../../lat.md/tools.md), [finance](../../lat.md/finance.md) — Ledger / Obligations, [tool-catalog](../../lat.md/tool-catalog.md) — Observation and memory / Info, compliance, and systems, [agent-readiness](../../lat.md/agent-readiness.md)).

## What works now (verified, seed 1)

All orientation tools are registered, reachable through `invokeTool`, and return real state-derived data. Probe on a fresh seed-1 run (opening cash `10,000,000c`, opening NAV `27,486,000c`, one 60-head layer herd, no hired labour, no processing lines):

| Tool | Result | Current source |
|---|---|---|
| `get_value_added_status` | `OK`, empty `lines` / `batches` / `finishedLots`; later reports each finished lot's engine price and expected revenue | `src/farmbench/tools/registry/value-added-processing.ts:66-95` |
| `get_postharvest_status` | `OK`, empty `lines`/`processedKg` plus full `POSTHARVEST_LINES` profiles | `src/farmbench/tools/registry/crop-animal-expansion.ts:108-126` |
| `get_profit_levers` | `OK`; catalog now includes `value_added_line`, `value_added_batch`, `direct_sale`, `specialty_sale` | `src/farmbench/engine/profit-opportunities.ts:23-45`, tool at `src/farmbench/tools/registry/profit-levers.ts:17` |
| `get_upcoming_obligations` | `OK`; returned the day-1 lease rent of `450,000c`, horizon-sorted | `src/farmbench/tools/registry/finance.ts:734`, `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` |
| `observe` / account reads | cash, inventory, NAV, notices, obligations and the payable wall project through `buildObservation` | `src/farmbench/engine/observe.ts#buildObservation` |

Value-added is now part of the default observation, closing v1 F-07: `Observation.valueAdded` is declared at `src/farmbench/engine/observe.ts:418`, populated at `:915-918` from `valueAddedObservation` (`:1424-1435`: `hasLines`, `lineCount`, `batchCount`, `batchesInFlight`, `spoiledBatches`); spoilage raises a `value_added:spoilage` alert at `:1408-1421`; opportunities are projected with `{id, tool, label, requires}` at `:841-848`; and named deadlines (60-day horizon) at `:714-723`/`:1270-1404`.

The processing tools are not stuck with `['action']`-only provider schemas. `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` merges `COMMON_TOOL_ARG_KEYS` into every fallback schema (`:149`); `get_value_added_status` now has its own entry in `src/farmbench/tools/input-schema-fallbacks.json` (`"get_value_added_status": ["action","lineId","batchId"]`), closing v1 F-09.

## What is broken or missing now

- **The lever catalog overstates reachability.** `PROFIT_OPPORTUNITIES` advertises `value_added_batch`, `direct_sale` and `specialty_sale` (`profit-opportunities.ts:28-45`), and `opportunityAvailable` gates them only on "an owned line" / "any inventory" / "a VAL-LOT exists" (`:154-159`). It does not tell the agent that, on the opening farm, no public tool can produce the `produce` or `meat` kg inputs required by three of the five lines (see stage 2 / finding N-1), nor that the milk-fed lines require a lactating dairy herd plus a milking parlor before `collect` can yield a kg lot (`src/farmbench/tools/livestock/registry-livestock.ts:490-508`). The lever is discoverable but its prerequisites are under-described.
- **Orientation cannot reveal the capital write-down.** `build_processing_line`'s description promises "adds a NAV-bearing structure" (`src/farmbench/tools/registry/value-added-processing.ts:25`), but the structure is booked at half capital (`value-added-processing.ts:225`) and holding NAV sums structures at resale value (`src/farmbench/engine/scoring.ts:115-116`). Probe: building a `wash_pack` line moved NAV `27,486,000c → 26,886,000c` after spending `1,200,000c` cash — an immediate `600,000c` loss. No read tool surfaces this.
- **`get_profit_levers` still lists a legacy duplicate** `processing` lever (`profit-opportunities.ts:106-111`) alongside `value_added_line` (`:22-27`), both pointing at `build_processing_line`. Cosmetic noise for a narrow strategy.

## Exact fixes

1. In `src/farmbench/engine/profit-opportunities.ts#opportunityAvailable`, refine the `value_added_batch` / `direct_sale` gates to surface a `requires` string naming the actual prerequisite chain ("lactating dairy herd + milking parlor for cheese/butter; no public producer for produce/meat lines"), rather than the current generic "raw kg lot".
2. In `src/farmbench/tools/registry/value-added-processing.ts` and `src/farmbench/tools/registry/crop-animal-expansion.ts`, append a one-line horizon/capital caveat to the two build descriptions so an agent does not assume full capital is retained in NAV (paired with the F-08 NAV fix).
3. Remove the redundant `processing` lever at `profit-opportunities.ts:106-111` (or merge it into `value_added_line`).

See [findings-and-fixes.md](findings-and-fixes.md) F-07, F-09, F-08, N-1.
