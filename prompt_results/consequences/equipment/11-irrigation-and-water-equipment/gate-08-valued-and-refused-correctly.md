# Gate 8 — Valued and refused correctly

Every crop/water-dependent outlet consumes the same persisted moisture, drought-damage and safety truth at verified outlets; weaker-outlet parity is only partial.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Crop sale reads persisted water/drought damage | `src/farmbench/engine/variable-irrigation.ts#settleVariableIrrigation` |
| Registration/availability | Gate codes refuse no-right/expired/burst runs | `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility` |
| Handler | Grade/discount derives from settled water truth | `src/farmbench/engine/variable-irrigation.ts#variableIrrigationFactor` |
| Engine mutation | Caller-supplied overrides cannot rewrite persisted water | `src/farmbench/engine/water-rights.ts#resolveWaterCallerInput` |
| Scheduler/Night caller | No Night path revalues drought-damaged output | `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | Pivot/structure/well condition persists into quotes | `src/farmbench/engine/machinery.ts#resaleValueAtCondition` |
| Observation/alert | Refusal codes disclosed with enabling recovery | `src/farmbench/tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates` |
| Recovery | Repaired assets quote post-repair truth, history kept | `src/farmbench/engine/machinery.ts#auctionSettlement` |
| Buyer/disposal | Forced sale cannot launder drought damage | `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |
| Ledger/NAV settlement | Sale proceeds settle once without compounding | `src/farmbench/engine/scoring.ts#scoreFarmRun` |

MISSING — full parity: donation, feed diversion, custom irrigation, insurance, salvage
and collateral as exits for drought-damaged output were only partially verified to hit
the same gate; caller-forged moisture/right/grade/price resistance enumerated only at core.

Verdict: Partial
Evidence class: source-verified
