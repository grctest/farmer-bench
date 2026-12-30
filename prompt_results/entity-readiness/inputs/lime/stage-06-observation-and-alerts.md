# Stage 06 — Observation and alerts

## Scope

Verify the status/scouting tools and `buildObservation` disclose inventory,
rate, window and the next enabling tool; a hidden expiry or empty inventory is
agent friction.

## Evidence matrix

| Surface | Datum | Trace | Evidence class |
|---|---|---|---|
| `buildObservation` field | `ph`, `limeStatus`, `limeStale`, `limeAdvice` (status `acidic`/`in-band`/`at-ceiling`, `tonsPerAcre`, `totalTons`, `expectedPh`, `expectedPhDelta`, `optimalBand`, `enablingTool: 'apply_lime'`) | `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection`, merged into fields in `src/farmbench/engine/observe.ts` | source-verified |
| `get_soil_report` / alias `get_soil_status` | soil-test history, completed results, `lime.{status, spreaderId, stale, seasonsSinceApplication, reason}` | `src/farmbench/tools/registry/observe.ts` `get_soil_report` (order 20), `get_soil_status` alias (order 1.8) | source-verified |
| `get_nutrient_status` | `soil.ph`, `limeStatus`, sufficiency rows incl. `phQuality` | `src/farmbench/tools/registry/observability.ts` (order 1.93) | source-verified |
| `recommend_lime` | per-zone tons/acre from completed soil tests or field pH, `basis`, `enablingTool: 'apply_lime'` | `src/farmbench/tools/registry/w3-read-tools.ts` (order 1.98, read-only) | source-verified |
| `get_inventory` | lot rows including `productId: 'lime'`, quantity, unit, value | `src/farmbench/tools/registry/observe.ts` (order 2, read-only) | source-verified |
| `get_input_market` | state-derived lime quote and stock, ETA, supplier standing | `src/farmbench/tools/registry/markets.ts` (order 74) + `market-input-quote.ts` | source-verified |
| In-transit input exposure | `pendingInputs` in observation; `inputOrdersInTransitCents` on `get_input_market` | `src/farmbench/engine/observe.ts`, `src/farmbench/engine/input-market.ts#inputMarketObservation` | source-verified |
| Rejection guidance | `LIME_SPREADER_REQUIRED` carries `enablingTool: buy_machine | configure_machine`; `LIME_AGRONOMIC_WINDOW_CLOSED` carries pH/ceiling | `src/farmbench/tools/registry-work-order-lime.ts` | source-verified |
| Dedicated lime alert | none — there is no notice/alert for low lime inventory or missing spreader; only the field advisory and the rejection | `src/farmbench/engine/observe-alerts.ts` (no lime alert producer) | source-verified |
| Staleness disclosure | `limeStale` boolean on field; `get_soil_report` publishes full staleness reason; stale warning also added on `apply_lime` | `soil-grading.ts#limeStaleStatus`, `registry-work-order-lime.ts` | source-verified |

## Gaps / friction

- **Expected pH is overstated** for default surface application (L-04): the
  observation shows the full-rate pH step while `apply_lime` books 30% unless
  `incorporationPlanned: true`.
- **Missing enabling prerequisite in the observation**: `limeAdvice` tells the
  agent to call `apply_lime` without disclosing that an owned `lime_capable_spreader`
  with `lime_spreader_kit` is required; the prerequisite is only revealed after a
  refusal. Recoverable (the rejection includes the enabling tool), but hidden.
- **No dedicated low-inventory or overdue-stale notice**; the agent must read
  `get_inventory` or `get_soil_report`.
- `expectedPhDelta` parity is the actionable defect; inventory and window reads
  are otherwise discoverable.

## Status

- Observation exposes pH, rate, window status (optimal band/ceiling), staleness
  and the `apply_lime` enabling hint; inventory is exposed via `get_inventory`
  and `get_input_market`.
- Outcome: **partially functional** — discovery exists, but the expected pH is
  misleading and the spreader prerequisite is not disclosed until refusal.
- Runtime probe: not performed.
