# Stage 1 — Orientation (food-safety farmer)

Stage verdict: **Fully functional by source.** Evidence: **source-verified**; runtime not re-probed.

## Scope
`get_food_safety_status`, `get_herd_status`, `get_observation`: withdrawal countdowns, lineage, holds and enabling tools visible before sale.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `get_food_safety_status` at `w3-read-tools.ts:402`, `get_herd_status` at `foundation.ts:112`, single registry entries. | source-verified |
| Reachable | Read tools are provider-visible and phase-agnostic under `availableToolsForState` (`registry.ts:715`). | source-verified |
| Executed | Dispatcher `invokeTool` (`dispatcher.ts:901`) routes reads through the shared handler; no state mutation. | source-verified |
| Effective | Status derives from persisted herd treatments and lot lineage, not caller labels. | source-verified |
| Observable/recoverable | `buildObservation` (`observe.ts:2702`) projects holds/alerts with `enablingTool` values. | source-verified |
| Settled/durable | Read-only; no cash/inventory posting. | source-verified |
| Repeatable/economical | Pure reads repeat without charge; no runtime run executed. | source-verified (not runtime-probed) |

## Complete trace
- **Tool/action/schema:** `get_food_safety_status`, `get_herd_status(detail=herd|cohort|individual, cursor, limit)`, `get_observation`.
- **Registration/availability:** `TOOL_REGISTRY` (`registry.ts:579`), `providerVisibleTools` (`:741`), `availableToolsForState` (`:715`).
- **Handler:** `w3-read-tools.ts#foodSafetyStatusTool:399`, `foundation.ts` herd-status handler.
- **Engine mutation:** none (read-only).
- **Scheduler/Night caller:** none; status reflects `recordTreatment` output written by `registry-livestock-husbandry.ts:964`.
- **Persisted state/invariants:** treatments and lots in `state.livestock` / `state.inventory`, checked by `assertStateInvariants` (`invariants.ts:115`).
- **Observation/alert:** `observe.ts#buildObservation:2702`.
- **Ledger/NAV:** none.
- **Exact symbols:** `src/farmbench/tools/registry/w3-read-tools.ts:402`; `src/farmbench/tools/registry/foundation.ts:112`; `src/farmbench/engine/observe.ts:2702`.

## Positive path
Open status during an active withdrawal; assert countdown and hold are disclosed before any sale attempt.

## Negative / guard path
Open status with no treatments/holds; assert empty blocker list and no enabling tool is advertised unnecessarily.

## Findings raised in this stage
None. H-37-1 becomes observable only at sale time because status reads do not carry per-lot source-herd lineage into the sale gate.

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard`, default opening, 365 days (1,460 ticks).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/value-added-processing.ts#FinishedGoodSaleBlockWithSpoilage`, `src/farmbench/engine/postharvest.ts#postharvestProduceGrade`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
