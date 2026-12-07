# Stage 3 — Application

`soil_test` (`*`), `order_input` (`M/A/E`), `fertilise_field` (`M/A/E`), `apply_lime` (`M/A/E`).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `fieldWorkToolEntries` (`field-work.ts`), `inputsToolEntries` (`inputs.ts`), lime entry (`registry-work-order-lime.ts`) |
| Reachable | pass | phases `*` / `M/A/E`; inventory and machine prerequisites surfaced |
| Executed | pass | `applyNutrients`/`applyLime` (`soil.ts`) via completion handlers |
| Effective | pass | product→nutrient conversion `fertilizerNutrientApplication` (`fertilizer.ts`) validated before pools are touched |
| Observable/recoverable | pass | unknown product id rejected at boundary; enabling tools in errors |
| Settled/durable | pass | cash/inventory posted through the shared work-order settlement |
| Repeatable/economical | not re-probed | no runtime |

## Trace

- Tool/schema: separate entries; aliases admitted through `fallbackArgKeysFor`.
- Registration/availability: one entry each.
- Handler: `createLimeWorkOrder` (`registry-work-order-lime.ts`); fertilizer work-order builder (`registry-work-orders.ts`).
- Engine mutation: `soil.ts#applyNutrients`, `soil.ts#applyLime`.
- Scheduler/Night caller: work-order completion.
- Persisted state/invariants: soil pools, pH, inventory.
- Observation/alert: `get_nutrient_status` after application.
- Ledger/NAV: fertilizer/seed accounts.
- Source symbols: `fertilizerNutrientApplication` `engine/fertilizer.ts`; `applyNutrients` `engine/soil.ts`.
- Evidence class: source-verified (symbols/handlers present); settlement math not runtime-probed.

Verdict: **Fully functional** (source-verified wiring).
