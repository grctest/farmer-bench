# Stage 5 — Transport — welfare-premium farmer

**Stage verdict: Partially functional.** Evidence: **source-verified**; runtime **not re-probed**.

## Evidence matrix

| Public tool / action | Registration | Handler → engine mutation | Caller-trust boundary | Evidence class |
|---|---|---|---|---|
| `manage_livestock action=sell` (`transport`/`transportCondition`/`transportHours`), `auction`, `processor_delivery`, `cull_livestock`, `send_to_processing` | `tools/livestock/registry-livestock.ts`, `tools/registry/markets.ts` | `engine/livestock-processing.ts#processorTransportSettlement/#processorDeliveryAcceptance/#auctionSale`, `engine/livestock-welfare.ts#transportWelfare` | some outlets deliberately ignore caller transport values; echoed in `ignoredArgs` | source-verified |
| pickup risk | engine | `engine/livestock-health.ts#processorPickupOutcome:292` | receives average `healthPct` as `welfareScore` from `engine/livestock.ts:622-637` | source-verified |

## Complete trace

Condition/hours used, mortality/shrink, welfare violation and price effect are wired per outlet. The gap is WP-04: pickup risk is a health proxy rather than the welfare band.

## Findings touching this stage

- **WP-04 (Low) — pickup risk uses average health instead of `herdWelfare(...).score`.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — WP-04 remains open in current source. Current relevant symbols: `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`, `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
