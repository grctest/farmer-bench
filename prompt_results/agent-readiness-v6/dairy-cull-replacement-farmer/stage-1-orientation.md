# Stage 1 — Orientation (dairy-cull farmer)

**Stage verdict: Fully functional.** Age, production, condition, SCC, cull class/value, empty stalls, replacement due and slot capacity are visible.

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| Herd/genetics/observation status readable | `get_herd_status` (`foundation.ts:1021`), `get_genetics` (`registry-livestock-depth.ts:163`), `get_observation` (`observe.ts:2702`) | source-verified | pass |
| Cull candidacy read quote | `SalesCullObservation` (`observe.ts`), `cullQuoteForHerd:2079` | source-verified | pass |
| Processor queue / slots | `send_to_processing` read path (`markets.ts`), `get_processor_queue` | source-verified | pass |
| Replacement due, empty stalls | `get_herd_status` replacement block `foundation.ts:324`; `get_genetics` `registry-livestock-depth.ts:719` | source-verified | pass |

## Complete trace

- **Public tools / schema:** `get_herd_status`, `get_genetics`, `get_observation`, `get_processor_queue`; schemas via `exportToolSchemas:807`.
- **Registration / availability:** `foundationToolEntries:1021`, `livestockToolEntries:81`, `marketsToolEntries:223`; `availableToolsForState:715`.
- **Handler → engine:** read handlers; cull quote from `cullQuoteForHerd:2079`.
- **Scheduler / Night caller:** Night herd pass.
- **Persisted state / invariants:** herd/stall/slot seams; `assertStateInvariants:115`.
- **Observation / alert:** cull/replacement readouts.
- **Ledger / NAV:** read-only.
- **Repeatability:** safe.

No open finding at this stage.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Fully functional by source** — no still-open finding in `findings-and-fixes.md` maps to this stage. Implementation context: New/relevant symbols: `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`, `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`.
Changed files: `src/farmbench/engine/dairy-operations.ts`, `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/tools/livestock/registry-livestock-depth.ts`. Historical stage analysis above is retained; no runtime probe was run.
