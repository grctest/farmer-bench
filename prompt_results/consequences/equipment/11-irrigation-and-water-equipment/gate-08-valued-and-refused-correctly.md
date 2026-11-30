# Gate 8 — Valued and refused correctly (irrigation/water)

Every verified crop/water-dependent outlet consumes the same persisted moisture, drought-damage and safety truth; caller labels cannot override it, but weaker-outlet parity is only partially closed.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Crop sales; pivot/structure/well resale; collateral reads the same quote basis | `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` |
| Registration/availability predicate | Quotes/grades derive from persisted moisture/drought/condition, never caller-supplied moisture, weather, right, grade or price | `src/farmbench/engine/water-rights.ts#variableIrrigationFactor` (via `settleVariableIrrigation`), `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` |
| Handler | `settleVariableIrrigation` settles metered water into yield truth; `auctionRealisedGrossCents` -> `auctionSettlement` settles asset value | `src/farmbench/engine/variable-irrigation.ts#settleVariableIrrigation`, `#setVariableIrrigation`, `#variableIrrigationFactor`, `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents`, `#auctionSettlement` |
| Engine mutation | Drought/water damage locked into crop/asset state before any outlet reads it | `src/farmbench/engine/water-rights.ts#droughtSeverityForState` |
| Scheduler/Night caller | N/A (point-of-sale computation over Night-persisted state) | — |
| Persisted state | Field water/moisture, drought legacy, burst/right history, pivot/well/structure condition, lease/lien/in-use flags, damaged output lots | `src/farmbench/engine/water-rights.ts#burstActive`, `#WATER_RIGHT_EXPIRED_CODE` |
| Observation/alert | Pre-sale water/damage reads expose discount/refusal before commitment | `src/farmbench/engine/water-rights.ts#burstPipeOutcome` |
| Recovery action | Winterize/repair/drainage history is retained in value (no free restoration) | `src/farmbench/engine/machinery.ts#resaleValueAtCondition` |
| Buyer/disposal gate | This gate's subject: buyers discount drought/water-damaged output; damaged/leased/liened/in-use pivot/well/structure quote lower; forced sale uses the same path | `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |
| Ledger/NAV settlement | Proceeds, discounts, fines and repair post once; NAV reads the same basis | `src/farmbench/engine/scoring.ts#computeNav` |

Gap (F-W5): donation, feed diversion, custom irrigation, insurance, salvage and collateral as alternate exits for drought-damaged output, plus caller override attempts (relabeled moisture, alternate buyer), are only partially verified to hit the same gate — recorded as a finding with required negative regressions.

Verdict: **Partially functional**

Evidence class: source-verified
