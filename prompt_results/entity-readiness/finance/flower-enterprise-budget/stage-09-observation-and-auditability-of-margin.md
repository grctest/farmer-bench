# Stage 9 — Observation and auditability of the margin

**Gate result:** Exposed ✓ (generic observation) · Reachable ✗ · Executed ✗ · Effective ✗ · Observable ✗ · Settled ✗ · Repeatable ✗ → **Not functional** (FBE-07).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** current code; **committed-artifact** intent from `lat.md/agent-readiness.md`, `lat.md/navigation.md`. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| `buildObservation` composes status/opportunities/deadlines from state | `engine/observe.ts#buildObservation:2280` | source-verified | Exposed ✓ (generic) |
| `SaleableLotObservation` exposes grade, discount, net quote, enabling tool | `observe-views.ts:352-407` | source-verified | Observable ✓ (generic) |
| `get_profit_levers` lists revenue/cost levers read-only | `tools/registry/profit-levers.ts`; `lat.md/tool-catalog.md:41` | source-verified (CA for doc) | Exposed ✓ (generic) |
| No per-cut revenue, cumulative cost, cull share, demand headroom or net margin output exists | `buildObservation:2280`; `observe-views.ts:352-407` | source-verified | **Observable ✗** (FBE-07) |
| `get_crop_guide` advisory economics is null for flowers | `observability.ts#getCropGuide:1499-1524` | source-verified | Observable ✗ |
| No flower lot reaches the saleable-lot readout | `harvest.ts:538`; `schemas.ts:43` | source-verified | Reachable ✗ |

## Full trace

- **Public tool / action + schema.** `get_observation({mode:'delta'})`, `get_field_status`, `get_crop_guide`, `get_profit_levers`; registry views at `tools/registry.ts:755,802`.
- **Registration / availability predicate.** `registry.ts:714`; observation tools are phase `*`; no flower data to project.
- **Handler.** `buildObservation:2280` assembles blocks from `FarmState`; `observe-views.ts#projectFieldBlocks:1589` and saleable-lot projection (`:352-407`) for known state.
- **Engine mutation.** None — read-only.
- **Scheduler / Night caller.** Observation system runs at `tick.ts#CANONICAL_SYSTEM_ORDER:41-42`.
- **Persisted state and invariants.** Reads ledger/inventory/market state; `assertStateInvariants:102`. No flower data.
- **Observation / alert.** No margin readout; a paper gross cannot be substituted because none exists for flowers.
- **Ledger / NAV settlement.** None at this stage.
- **Exact symbols.** `observe.ts:2280`; `observe-views.ts:352,1589`; `observability.ts:1438,1499`; `registry.ts:714,755,802`; `tick.ts:26`.

## Defects

FBE-07 (Medium): the margin is invisible to the agent. The fix must source it from ledger/lot truth, not from `cropEconomicIndicators` paper figures.
