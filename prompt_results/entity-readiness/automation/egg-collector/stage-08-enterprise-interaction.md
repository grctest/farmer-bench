# Stage 8 - Interaction with the enterprise it serves

**Verdict: Partially functional.** Collection is real; the contaminated-lot cleanup is not.

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Control Night, no asset | Pass | source-verified | no effect; with a rule only the advisory notice (`automation.ts:694-711`) |
| Control Night, no power | Pass | source-verified | power gate prevents execution (713-728) |
| Control Night, no layers | Pass, silent | source-verified | `layers.length === 0` -> state unchanged, no note (`automation-effects.ts:198`)
| Named downstream read | Pass | source-verified | egg lot in inventory consumed by egg sale/handling (`poultry.ts:1071`), contamination and disposal gates (`food-safety.ts:514-531,779-785`)
| Competes with layer housing | Partial | source-verified | collector clears floor-egg age/broken/contamination and broody state after taking eggs (231-238), even when the take is capped below `productUnits`
| Grading preserved | Pass | source-verified | grade A or contaminated (277-280); contamination also marks quarantine
| Failed collector not silently unserved | Partial | source-verified | no-layer and capped paths are silent (198, 227)
| Contaminated cleanup | **Fail** | source-verified | EG-M1: disposal gate cannot see the stamp

## Trace

Night: collector -> takes accrued eggs -> lot + ledger. Days: eggs sell through the standard product gates; contaminated ones are blocked but cannot be disposed. Fix EG-M1 and add a no-op note for the no-layer case.
