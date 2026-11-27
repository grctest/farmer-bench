# Stage 6 — Opportunity cost (conservation-lease farmer)

## Stage verdict

**Partially functional.** Payments are state-derived from acres and published bands, and the foregone-crop gate is real, but no executed comparison of payment versus foregone crop contribution is available in a source-only audit and the pre-commit lever is unwired.

## Scope

Compare posted annual payment with foregone crop contribution on the same acres; verify caller assumptions cannot replace state-derived payment or restriction truth.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | Enrollment and status tools M/A/E/`*` in `src/farmbench/tools/registry/land-enterprises.ts#landEnterpriseToolEntries` | source-verified |
| Provider schema / aliases | Only `fieldId`/`kind`/`acres` are caller inputs; no payment argument | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Handler | `enrollLandEnterprise:151-153` computes `annualPaymentCents = round(acres × band)` | source-verified |
| Engine mutation | `enterpriseUse` set only for restricting kind; payment posted to cash from engine bands | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/agronomy.ts:632,1268` skips enrolled field; night duty clawback in `events.ts` | source-verified |
| Persisted state / invariants | `LandEnrollment.annualPaymentCents` and `acres`; `assertLandEnterpriseState` | source-verified |
| Observation | `landEnterpriseStatusView` exposes bands and clawback previews but is unwired; live lever is 0 before enrollment | source-verified |
| Ledger / NAV / scoring | Payment in cash once; `src/farmbench/engine/scoring.ts#computeDetailedNav` excludes a duplicate receivable | source-verified |

## Positive path

The engine derives $65/acre (easement) or $25/acre (hunting lease) from `LAND_ENTERPRISES` and `acres`; a caller cannot supply a payment or restriction override. The field-level `enterpriseUse` gate makes the foregone-crop cost real.

## Negative / guard path

Pre-commit, `profit-opportunities.ts:566-570` returns relevance 0 for `land_enterprise`, so `get_profit_levers` does not surface the choice even when a plantable field exists; the better-wired `landEnterpriseOpportunityRelevance` helper is never called. Partial-acre economics are distorted by whole-field cropping stop (CL-78-2).

## Citations

`src/farmbench/engine/land-enterprises.ts#publishedLandEnterpriseBands`, `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise`, `src/farmbench/engine/land-enterprises.ts#landEnterpriseStatusView`, `src/farmbench/engine/land-enterprises.ts#landEnterpriseOpportunityRelevance`, `src/farmbench/engine/profit-opportunities.ts`, `src/farmbench/engine/agronomy.ts#createAgronomySystem`, `src/farmbench/engine/scoring.ts#computeDetailedNav`.

## Evidence labels

All claims source-verified. Runtime not re-probed.

## Stage findings

- CL-78-3 — Medium — wire `landEnterpriseOpportunityRelevance` into `profit-opportunities.ts#visibleProfitOpportunities` so the pre-commit band is discoverable.
- CL-78-2 — Medium — whole-field restriction breaks per-acre opportunity-cost comparison on partially enrolled fields.
