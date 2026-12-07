# Stages 7–8: Failure modes, invariants, repeatability and profit

Setup: seed 42, current ruleset, standard diversified farm, 365 days. Runtime not re-probed.

## Stage 7 — Failure modes and recovery

| Failure | Guard | Source | Recoverable |
|---|---|---|---|
| Hoe on non-row crop | `HOE_NON_ROW_CROP` at activation; `weedToolDecision` code at completion | `registry-work-order-activation.ts:860-871`; `application-constraints.ts:923-930` | yes, pick weeder |
| Hoe row-spacing mismatch | `ROW_SPACING_MISMATCH` | `registry-work-order-activation.ts:872-887` | yes, reselect implement |
| Hoe through closed canopy | `CANOPY_CLOSED` | `registry-work-order-activation.ts:888-905` | yes, wait or herbicide |
| Clean field | `WEED_PRESSURE_BELOW_THRESHOLD` + `enablingTool: scout_field` | `registry-work-order-activation.ts:907-919`; `MIN_WEED_SEEDBANK_FOR_PASS = 0.1` (`application-constraints.ts:855`) | yes |
| Over-large weed for mechanical | `WEED_TOO_LARGE_FOR_MECHANICAL` | `application-constraints.ts:931-939` | yes, use herbicide spray |
| Unowned tool | `VALIDATION_ERROR` + owned implements + `get_machinery_status` | `registry-work-orders.ts:1027-1042` | yes |
| Insufficient cash | order queues / charge fails at settlement | `agronomy.ts:2156-2180` | partially |
| Blocked label / resistance | `RESISTANCE_LIMIT`, `LABEL_VIOLATION`, `ENABLING_TOOL_REQUIRED` | `field-work-resistance.ts:256-268`; spray gates in `field-work.ts:357` | yes, rotate/clean |
| Duplicate application | No explicit booking dedupe; a second pass is blocked only once seedbank drops below 0.1 | `registry-work-order-activation.ts:907-919` | naturally gated |

Rejections preserve state (the handlers return the input `state` on refusal). No
destructive rejection was found. The missing explicit duplicate-pass idempotency
check is a residual friction, not a corruption.

## Stage 8 — Profit, invariants and repeatability

- Invariant: `assertFieldChemicalState` bounds seedbank and carryover and checks
  resistance is finite 0..1 (`invariants.ts:624-642`); zone seedbanks are bounded
  (`invariants-advanced-systems.ts:258`).
- Costs: `WEED_TOOL_ECONOMICS` charged once per completed order at Night
  (`agronomy.ts:770-812`, `2156-2169`).
- Yield preserved: `soilMemoryYieldFactor` (`yield.ts:373-382`) plus pest quality
  which consumes `field.weedSeedbank` (`agronomy.ts:1654`).
- Repeatability: state persists across years (see stage 5), so a second season
  starts from the first season's seedbank.

**Technical result: supported.** **Economic result: not verifiable from source** —
no fixed-seed reconciliation was run (no probe authorized) and no committed
reconciliation exists in the output scope. One seed could not establish entity
profitability anyway.

### Evidence matrix

| Item | Value | Evidence |
|---|---|---|
| Activation guards | `registry-work-order-activation.ts:848-919` | source-verified |
| Decision codes | `application-constraints.ts:911-966` | source-verified |
| Threshold | `MIN_WEED_SEEDBANK_FOR_PASS` (`:855`) | source-verified |
| Invariants | `invariants.ts:624-642`; `invariants-advanced-systems.ts:258` | source-verified |
| Settlement | `agronomy.ts:770-812`, `2156-2169` | source-verified |
| Economics | not run; no committed artifact | historical/none |
