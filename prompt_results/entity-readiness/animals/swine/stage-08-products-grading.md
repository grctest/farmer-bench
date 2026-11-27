# Stage 8 — Products and quality grading

**Verdict: Mostly functional.** Pork/piglet products, weight/health/withdrawal gates and grade-from-state are live. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `CULL_PRODUCT_BY_SPECIES.swine='pork'`; piglet product | `src/farmbench/engine/animal-enterprises.ts:128-137`; `livestock-growth.ts:242-248` (`weaned_piglet`) | source-verified |
| Processor acceptance gates weight/health/withdrawal/welfare | `src/farmbench/engine/livestock-processing.ts:738-781` | source-verified |
| Grade from persisted weight/condition/welfare/EPD | `livestock-processing.ts:798-816` (`calfCullGrade`) | source-verified |
| Caller `grade`/`gradeMultiplier` args ignored | `src/farmbench/tools/registry/markets.ts:1284-1287` | source-verified |
| Transport welfare applies to haul | `src/farmbench/engine/livestock-welfare.ts:320-366`; `livestock-processing.ts:827-840` | source-verified |

## Full trace

- **Public tool / exact schema.** `send_to_processing`/`sell_livestock` with head/weight and sale channel; grade supplied by seller is explicitly ignored.
- **Handler / engine mutation.** `processorDeliveryAcceptance` refuses quarantine/withdrawal/underweight/overweight/welfare-below-floor; accepted lots carry a state-derived grade and multiplier.
- **Night caller.** Night settlement consumes persisted lot grade.
- **State + invariants.** Lot quantity/grade persisted; invariants reject negative/duplicate lots.
- **Observation / alert.** Rejection reasons specific and non-destructive.
- **Ledger / NAV.** Cash posted once from graded price; inventory removed.
- **Exact source symbols.** `processorDeliveryAcceptance` `livestock-processing.ts:738`; `calfCullGrade` `:798`; `transportWelfare` `livestock-welfare.ts:320`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Piglet cannot be passed as market pork: wean gate (`WEAN_MIN_AGE_DAYS.swine=21`, weight share) and species product mapping separate `weaned_piglet` from `pork`. Pass.
- "75¢/lb pork, 5000¢/head piglets" are catalog-derived market prices; no literal constant pair found in the acceptance path — figure drift SW-08 (Low).
