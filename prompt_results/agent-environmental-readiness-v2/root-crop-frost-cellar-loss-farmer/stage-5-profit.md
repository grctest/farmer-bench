# Stage 5 - Profit

Does the regraded lot settle at the lower grade through every outlet, with a fixed-seed counterfactual showing the protected lot earns more?

## Verdict: Not verifiable

Corrected in the enhancement pass from "Fully functional": the pricing path is
source-verified, but the stage's fixed-seed counterfactual was explicitly not
run, so the "protected lot earns more" claim is unmeasured - the same standard
applied to the produce-holding report's Profit stage.

## Evidence matrix

| Check | Result | Evidence | Class |
|---|---|---|---|
| Regrade is persisted | `lot.grade` rewritten by the Night pass | `src/farmbench/engine/crop-quality.ts:519-526` | source-verified |
| Sale grade is state-derived | `spotQuoteForLot` uses `effectiveGradeForLot(lot)` | `src/farmbench/engine/markets.ts:763-785` | source-verified |
| Every outlet shares the grade | single quote chain used by settlement and observation | `lat.md/crops.md#Engine-authoritative settlement` | committed-artifact |
| Protection improves outcome | protected lots skip the shrink/regrade | `src/farmbench/engine/crop-quality.ts:498-500` | source-verified |
| Fixed-seed counterfactual | **Not run** - runtime not authorized | - | - |

## Per-stage trace

- **Tool / schema:** `sell_spot` and the alternate outlets.
- **Registration / availability:** markets domain.
- **Handler:** `spotQuoteForLot` / `sellSpotLot`.
- **Engine mutation:** inventory removed, cash credited at the engine quote.
- **Scheduler / Night caller:** the grade was already persisted by the Night pass before sale.
- **Persisted state / invariants:** lot grade/quantity/value are engine-owned; caller grade labels are ignored.
- **Observation / alert:** `cropQualityOutlook` / storage status show the regraded lot.
- **Ledger / NAV:** sale proceeds post to cash; NAV reflects the reduced lot value before sale.

## Notes

Because the frost pass writes the lot's own grade and quantity, every outlet that prices from lot state settles the loss exactly once. The protected-vs-unprotected comparison is arithmetically certain (protected keeps `quantity` and `valueCents`), but the requested fixed-seed counterfactual was not executed; it is marked not re-probed rather than claimed.
