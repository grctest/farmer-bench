# Stage 4 — Best and worst use (`seed-* / variety ids`)

Correct-rate versus wrong-rate planting is differentiated by a live out-of-band warning and a population-factor yield response, but an out-of-band rate is not hard-rejected.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Out-of-band detection | `effectiveSeedsPerAcre` vs `seedPopulationBandFor` (registry-work-order-planting.ts:799-809) | source-verified | present |
| Response | warning `population_out_of_band:<n>:<min>_<max>` | source-verified | present (warning only) |
| Variety mismatch | `rankVarietiesCanonical` discounts late maturity/frost risk (:242-320) | source-verified | present |
| Hard rejection | no `OUT_OF_BAND` reject code | source-verified | gap |

## Complete trace

- **Public tool/action:** planting work order with seed units/rate and optional variety.
- **Registration/availability:** shared registry chain.
- **Handler:** computes `populationFactor = min(1, seedUnits/targetUnits)`; emits a warning when effective seeds/acre fall outside the band.
- **Engine mutation:** books planting with the computed population factor.
- **Scheduler/Night caller:** crop-completion applies emergence and yield population response.
- **Persisted state/invariants:** `populationFactor` persisted; invariants at commit.
- **Observation/alert:** warning is returned in tool data and the population guide discloses the band.
- **Ledger/NAV:** no extra posting for the choice itself.

## Related findings

F-02 (partial persistence weakens the observable contrast).

## Resolved / now-fixed

None newly resolved; out-of-band warning confirmed live.

## Evidence class note

All claims **source-verified**; no runtime probe. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `products.ts`, `schemas.ts`, `seed-populations.ts`, `crop-zones.ts`, `fertilizer.ts`, `ledger.ts`. Open finding(s) carried here: `F-02`. No runtime provider or full suite was run.
