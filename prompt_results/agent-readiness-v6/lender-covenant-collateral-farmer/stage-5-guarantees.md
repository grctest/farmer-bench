# Stage 5 — Guarantees

## Stage verdict

Not functional (core mechanic). The guarantee path exists only as a read-only pricing calculator; no public tool or Night pass posts a fee, discounts the rate, or unlocks credit from a guarantee (source-verified; runtime not re-probed).

## Scope

Verify `request_credit product=government_guaranteed` versus `get_lender_status whatWhatIf=true guaranteePct=...` — underwriting, cap, lag, rate, fee posting and whether the guarantee calculator is only a quote or a live credit mechanism.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `request_credit` in `src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries`; guarantee quote surfaced by `get_lender_status`. | source-verified |
| Provider schema / fallback / aliases | `guaranteePct`, `guaranteedAmountCents` accepted as what-if inputs only. | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool`; guarantee what-if does not mutate. | source-verified |
| Handler | Quote computed in `src/farmbench/engine/lender.ts#guaranteePricingCents` (:818) and attached to status extras at :889-894. | source-verified |
| Engine mutation | None: `guaranteePricingCents` has no tool/Night mutation caller; `src/farmbench/engine/credit.ts#creditDecision`/`#creditRateBps` do not consume the quote. | source-verified |
| Scheduler / Night caller | None for guarantee fees or rate discounts. | source-verified |
| Persisted state / invariants | No guarantee-fee or guarantee-unlocked-credit state written. | source-verified |
| Observation | Quote shown only in `get_lender_status` extras. | source-verified |
| Ledger / NAV / scoring | No `postLedgerEntry` from guarantee pricing; no NAV effect. | source-verified |

## Positive path (as implemented)

An agent requests a what-if guarantee quote and sees a fee/rate projection; `request_credit product=government_guaranteed` runs the ordinary underwriting path without guarantee-derived terms.

## Negative / guard path

No guarantee-specific rejection or unlock exists; the quote cannot be materialized. This is the persona's advertised edge and it is unwired.

## Citations

`src/farmbench/engine/lender.ts#guaranteePricingCents` (:818), status extras (:889-894); `src/farmbench/engine/credit.ts#creditDecision`, `#creditRateBps`; `src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries`.

## Stage findings

- **LC-6 — High — still-open:** guarantee pricing is read-only; see findings-and-fixes.md for the exact fix and regressions.
