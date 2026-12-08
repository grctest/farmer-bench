# Stage: downstream disease and NAV

Traces the consequence of an unprotected herd at the next disease draw.

## Evidence matrix

| Stage gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Yes | Disease draw runs inside the livestock Night tick (`livestock-disease.ts#advanceHerdDisease`). | source-verified |
| Reachable | Yes | Called from the livestock tick path (`livestock-tick.ts#advanceHerdForTick`). | source-verified |
| Executed | Yes | `annualRisk = 0.02 * housingRisk * (0.5+density) * (1 - vaccinationCoverage) * programmeMultiplier * max(1,intro)` (`livestock-disease.ts:277-295`, formula at `:288-294`). | source-verified |
| Effective | Yes | With no vaccination record `vaccinationCoverage` is 0, raising risk; a hit stamps severity `0.3`, `14` days and quarantine (`livestock-disease.ts` around `advanceHerdDisease`). | source-verified |
| Observable / recoverable | Yes | Disease/quarantine surfaces through the sale gate and observation; treatment paths exist. | source-verified |
| Settled / durable | Yes | Herd disease state persists; mortality settles through `settleMortality` into herd head/value (`livestock.md` Herds). | source-verified |
| Repeatable / economical | Yes | Risk is a converted annual hazard, deterministic from seed. | source-verified |

## Trace

- **Consumer:** `vaccinationCoverageFor` (`livestock-disease.ts:97-123`) inside `advanceHerdDisease`.
- **Mutation:** herd `disease` state (severity, daysRemaining, quarantine) and later head loss through the livestock tick.
- **Observation:** quarantine blocks the sale gates; animal-care/health tools expose status.
- **NAV:** head and condition losses move the herd bucket of NAV (`scoring.md` NAV and outcomes).

## Result

An unprotected herd takes the real disease hit: coverage is zero when no record exists, so the annual risk is not reduced. This is the intended coupling and is **fully functional**. The economic result is that a cold-chain failure produces a real, observable loss at the next tick, even though the agent could not see the degraded cold chain beforehand.
