# Stage 2: Treatment discipline — food-safety traceability farmer

## Stage verdict

Partially functional (source-verified; runtime not re-probed).

## Scope

Product/species rules, dose and route, vet-script requirements, per-head vs whole-herd scope, minimum withdrawal, overdose extension and persistent treatment ids.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `manage_livestock action=treat` in `tools/livestock/registry-livestock-husbandry.ts#treatLivestock` | source-verified |
| Provider schema / aliases | Handler reads product/head/dose/route/vet-script keys; fallback table registers the livestock aliases | source-verified |
| Dispatcher validation | Livestock-domain availability predicate in `tools/registry.ts#availableToolsForState`; phase gating | source-verified |
| Handler | `treatLivestock` → `engine/livestock-health.ts#recordTreatment` (also called by herd-work, nutrition, routine-husbandry) | source-verified |
| Engine mutation | `recordTreatment` writes `startedTick + withdrawalTicks` per treatment; `withdrawalTicksRemaining` reads the persisted record | source-verified |
| Scheduler / Night caller | Night herd-care pass advances treatment clocks | source-verified |
| Persisted state / invariants | Treatment records are bounded; ids persisted on herd state; `assertStateInvariants` checks integer ticks | source-verified |
| Observation / alert | `checkLivestockSaleAllowed` and `withdrawalTicksRemaining` surface active holds to reads | source-verified |
| Ledger / NAV / scoring | Treatment costs post to ledger at invocation; no scoring-only shortcut | source-verified |

## Positive path

A product-legal, vet-scripted treatment records a persistent treatment id and a withdrawal window; every sale gate reads the persisted clock.

## Negative / guard path

An invalid product/species or missing script is rejected before mutation; the rejection is typed and non-destructive.

## Exact source citations

- `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#treatLivestock`
- `src/farmbench/engine/livestock-health.ts#recordTreatment`, `#checkLivestockSaleAllowed`, `#withdrawalTicksRemaining`

## Evidence labels

**source-verified**; no runtime probe.

## Stage-specific findings

- **H-37-1 (High):** `food-safety.ts#matchingWithdrawalActive:76-94` uses a species-wide fallback whenever a raw lot has no `sourceHerdIds`. A treated dairy cow can therefore block the sale of milk lots from other, untreated dairy herds; clean operators face hidden over-blocks with only a generic enabling tool.
