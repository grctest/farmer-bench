# Stage 2 — Destination ranking

**Stage verdict:** Partially functional · **Technical:** Partially functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

Use get_elevator_matrix for a real lot or crop/quantity; trace catalog buyer eligibility, basis/premium, moisture disposition, drying/shrink, freight, shared receiving capacity, competitor bookings and rank arithmetic without inventing a rank_haul_destinations tool or trusting caller basis.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/logistics.ts#get_elevator_matrix — logistics, '*'` | advisory helper is exposed only through this registered read | source-verified |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | lotId/bushels/moisturePct aliases admitted | source-verified |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | validation before handler | source-verified |
| Handler | `src/farmbench/tools/registry/logistics.ts#get_elevator_matrix` | calls rankHaulDestinations and destinationRealizedPriceCents | source-verified |
| Engine mutation | `src/farmbench/engine/elevator.ts#elevatorMoistureDisposition / #buildSettlementTicket / #elevatorQueueThroughput` | disposition, shrink, dockage and queue math | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/market-system.ts#createMarketSystem` | Night receiving/queue state advances | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/storage-state.ts#InventoryLotState` | preview does not mutate lots | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | buyer standing and queue state observable | source-verified |
| Ledger / NAV / scoring | `N/A — advisory preview` | ranking does not post cash | source-verified |

## Positive path

Ranked offers combine catalog basis/premium with moisture dockage, shrink and haul cost; the top offer drives a previewed ScaleTicket-style line set.

## Negative / guard path

rankHaulDestinations is a helper, not a public tool; caller basis/premium values are not settlement truth because the ticket is rebuilt from engine market price at sale.

## Exact citations

- `src/farmbench/tools/registry/logistics.ts#rankHaulDestinations`
- `src/farmbench/engine/elevator.ts#destinationRealizedPriceCents`
- `src/farmbench/engine/elevator.ts#buildSettlementTicket`
- `src/farmbench/engine/elevator.ts#elevatorMoistureDisposition`

## Stage findings

No stage-specific defect confirmed in the current tree; see `findings-and-fixes.md` for cross-stage items.
