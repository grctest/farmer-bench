# Stage 9 - Interaction with the dairy enterprise it serves

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Mix consumes the four component lots and persists a `tmr-ration` lot | `src/farmbench/tools/registry/inputs.ts` (`mix_tmr`: inventory decrement, `rationLot.components`, `tmrMix.componentKg`) | source-verified |
| 7-day dairy top-dress stamp | `mix_tmr` (`fedTMRUntilDay/Year` on the dairy herd) | source-verified |
| Top-dress feeds milk | `src/farmbench/engine/livestock-tick-helpers.ts` (1.1 multiplier while `fedTMRUntilDay` covers the day) | source-verified |
| Ration completeness cuts output when a component is missing | `src/farmbench/engine/livestock-ration.ts#evaluateRation` (`outputMultiplier` 0.75 substitute, 0.5 empty, `RATION_INCOMPLETE`, forbidden 0.5) | source-verified |
| Ration feeds the husbandry/milk path | `src/farmbench/engine/livestock-husbandry.ts` (`evaluateRation` at line ~291); `livestock-nutrition.ts` | source-verified |
| Per-cow milk and tank | `src/farmbench/engine/dairy-operations.ts#dailyMilkKg`, `#dairyTankTick` | source-verified |
| Withdrawal/sale-blocked milk gate | `dairyTankTick` tank gates (`tankCoolingOk`, dump share); `src/farmbench/engine/livestock-processing.ts` withdrawal gates | source-verified |

## Notes

- The seam is real, not record-only: the composition persisted by the handler is the authoritative input to `evaluateRation`, which returns a multiplier consumed by the herd tick; the top-dress stamp separately adds 10% to milk.
- **TMR-F02 (Low)**: the flat +10% top-dress has no health/SCC effect and skipping it is an opportunity cost, not a penalty; the completeness multiplier is the real consequence of an incomplete ration.
- Milk from a treated cow is gated by withdrawal/tank-dump state in the dairy path, independent of the wagon.
