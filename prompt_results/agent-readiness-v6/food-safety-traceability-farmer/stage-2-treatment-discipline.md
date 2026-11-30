# Stage 2 — Treatment discipline (food-safety farmer)

Stage verdict: **Fully functional by source.** Evidence: **source-verified**.

## Scope
`manage_livestock action=treat`: product/species rules, dose/route validation, vet script, per-head vs whole-herd scope, minimum withdrawal, overdose extension, persistent treatment IDs.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `treat` handler at `registry-livestock-husbandry.ts:964`, exported through livestock tool entries (`:1568`). | source-verified |
| Reachable | Herd/product prerequisites enforced in handler; schema aliases via `input-schema-fallbacks.ts:232,909`. | source-verified |
| Executed | Dispatcher validation (`tool-validation.ts:43`) → `treatLivestock` → `recordTreatment` (`:35`). | source-verified |
| Effective | `withdrawalTicksRemaining` (`:66`) reads persisted treatment ticks; `checkLivestockSaleAllowed` (`:92`) consumes them. | source-verified |
| Observable/recoverable | status tools disclose active withdrawals and enabling tools. | source-verified |
| Settled/durable | Treatment ids/units persist on herd state; invariants checked at `invariants.ts:115`. | source-verified |
| Repeatable/economical | Repeat treatment extends withdrawal; guard paths reject by validation code; no runtime probe. | source-verified (not runtime-probed) |

## Complete trace
- **Tool/action/schema:** `manage_livestock action=treat` with product, dose, route, herd/animal scope and vet-script arguments.
- **Registration/availability:** livestock husbandry tool entries; `TOOL_REGISTRY:579`; `availableToolsForState:715`.
- **Handler:** `registry-livestock-husbandry.ts#treatLivestock:964`.
- **Engine mutation:** `livestock-health.ts#recordTreatment:35` appends a treatment with `startedTick`, `withdrawalTicks` and a durable id.
- **Scheduler/Night caller:** none for treatment itself; withdrawal countdown consumed by sale gates in Night and dispatch.
- **Persisted state/invariants:** herd treatments; `assertStateInvariants:115`.
- **Observation/alert:** `get_food_safety_status` and `get_herd_status`; `buildObservation:2702`.
- **Ledger/NAV:** treatment cost posts through the husbandry handler only; no extra settlement helper without a caller is claimed.
- **Exact symbols:** `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:964,1568`; `src/farmbench/engine/livestock-health.ts:35,66,92`.

## Positive path
Treat a sick animal with a valid product/dose; assert a persisted treatment id and a withdrawal that counts down in integer ticks.

## Negative / guard path
Treat with an unapproved product or under vet-script requirement; assert `VALIDATION_ERROR` and no state mutation.

## Findings raised in this stage
None.

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/value-added-processing.ts#FinishedGoodSaleBlockWithSpoilage`, `src/farmbench/engine/postharvest.ts#postharvestProduceGrade`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
