# Stage 5: Recovery

## Evidence matrix

| Gate | Observation | Symbol (file:line) | Evidence class |
| --- | --- | --- | --- |
| Clean SKU | `sheep-mineral` species scope includes sheep → `clean` assessment | `engine/livestock-nutrition.ts:547-556` | source-verified |
| No second toxicity | no dose/stamp/vet charge for a clean assessment | `tools/livestock/registry-livestock.ts:726-753` | source-verified |
| Recommended product | `assessCopperRisk` recommends `sheep-mineral` on mismatch | `livestock-nutrition.ts:645-666` | source-verified |
| Withdrawal expiry | day-ordinal horizon, persists until it passes | `livestock-nutrition.ts:668-683`; `zone-observability.ts:672-684` | source-verified |
| Observability | `COPPER_RISK` band + recommendation | `observe.ts:2605` | source-verified |

Switching to `sheep-mineral` produces a clean assessment: no new copper dose, no additional vet charge, and no new withdrawal stamp. The already-booked withdrawal from the poisoning episode remains until its 28-day horizon passes, and the sale gate observes it. The observation names the recommended product.

**Stage 5 verdict: Fully functional.**
