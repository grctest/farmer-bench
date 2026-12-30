# Stage 4 — Application

**Gate under test.** The fertiliser order debits inventory and cash once and
`applyCropNutrientUptake` sees the credited pool.

**Result: Partially functional (source-verified).**

- Exposed — yes: `fertilise_field` (`field-work.ts:598`, order 16,
  domain `field_work`, phase `M/A/E`).
- Reachable — yes: booking needs delivered `fertilizer-n` inventory and a
  valid field; completion settles via the crop work-order path.
- Executed — yes: `createFertilizerWorkOrder` creates a `fertilize_soil`
  work order; `applyFertilizerWorkOrder` consumes inventory once and posts
  the expense once.
- Effective — partial: the nitrate credit is advisory only; the booked
  `rate_lb_ac` is the caller or prescription rate and the credit appears in
  `creditedNRecommendation` and a `corn_underfed` warning, never as an
  enforced rate.
- Observable — yes: `get_fertilizer_applications` reports completed
  applications; the order response echoes `creditedNRecommendation`,
  `decayedNitrateCreditLbPerAcre` and warnings.
- Settled and durable — yes: inventory is consumed at completion and the
  ledger posting is a single `fertilizer` debit / `inventory` credit.
- Repeatable and economical — yes: one debit per work order; booking
  reserves but does not consume.

## Evidence matrix

| Check | Evidence class | Source |
|---|---|---|
| `fertilise_field` is exposed with a closed schema | source-verified | `src/farmbench/tools/registry/field-work.ts:598-619` |
| Booking reserves quantity and refuses over-reservation | source-verified | `src/farmbench/tools/registry-work-orders.ts:1802-1814` (`reservedInventoryQuantity`) |
| Completion consumes inventory once | source-verified | `src/farmbench/engine/crop-operations.ts:798` (`consumeFertilizerInventory`) |
| Expense posted once at completion | source-verified | `crop-operations.ts:598-617` (`fertilizer` debit / `inventory` credit) |
| N application reaches the soil pool | source-verified | `crop-operations.ts:576` (`applyNutrients`) |
| `applyCropNutrientUptake` reads `soil.nitrogenKgHa` (incl. settled credit) | source-verified | `src/farmbench/engine/crop-nutrients.ts:189-245`; called at `src/farmbench/engine/agronomy.ts:1465` |
| Credit does not change the booked rate | source-verified | `registry-work-orders.ts:1701-1714` (only a warning) |
| Completed applications are observable | source-verified | `src/farmbench/tools/registry/observe.ts:721-745` (`get_fertilizer_applications`) |
| `soil_test` cash is mutated directly instead of via `applyEffects` | source-verified | `field-work.ts:1283-1368`; contrast `src/farmbench/engine/effects.ts:108-143` |

## End-to-end trace

| Leg | Detail |
|---|---|
| Public tool | `fertilise_field` (`field-work.ts:598`, order 16) |
| Handler | `fieldWorkToolEntries` → `createFertilizerWorkOrder` (`registry-work-orders.ts:1407`) |
| Mutation | `createOperationWorkOrder('fertilize', …, { kind: 'fertilize_soil' })` → at completion `applyFertilizerWorkOrder` (`crop-operations.ts:528`) → `consumeFertilizerInventory` + `applyNutrients` |
| Night caller | completion runs in the agronomy/crop work-order settlement, not Night: `crop-completion.ts:1766` → `applyFertilizerWorkOrder` |
| Observation | `get_fertilizer_applications` (`observe.ts:721`); order response echoes `creditedNRecommendation`, `decayedNitrateCreditLbPerAcre` |
| Ledger effect | `fertilizer` debit / `inventory` credit at completion for the consumed lot book value (`crop-operations.ts:598-617`); cash was debited at purchase (`buy_inputs`) |
| Exact source symbols | `createFertilizerWorkOrder` (`registry-work-orders.ts:1407`), `applyFertilizerWorkOrder` (`crop-operations.ts:528`), `consumeFertilizerInventory` (`crop-operations.ts:798`), `applyCropNutrientUptake` (`crop-nutrients.ts:189`) |
| Evidence class | source-verified (all rows) |

## Notes

- Cash is not debited by the application itself: the model is
  accrual-based. Fertiliser is purchased (cash out) and the application
  recognises the expense from the lot's book value against the `inventory`
  asset account. The "debit cash once" requirement is therefore satisfied
  by the purchase path, not the application path.
- The soil-test credit reaches `applyCropNutrientUptake` only indirectly,
  through the stage-2 settlement top-up of `soil.nitrogenKgHa`. The
  recommendation's credit never binds the applied rate.
- The `soil_test` handler writes `finance.cashCents = cash − cost` by hand
  after posting the ledger (`field-work.ts:1326`), bypassing `applyEffects`
  and its invariant check. That is the ledger-bypassing cash update STN-04.
- No runtime probe was performed.

## Findings surfaced in this stage

- STN-02 (High) — the order's `decayedNitrateCreditLbPerAcre` disagrees
  with the readout on bare ground.
- STN-04 (Medium) — `soil_test` cash bypasses the effect/ledger authority.
