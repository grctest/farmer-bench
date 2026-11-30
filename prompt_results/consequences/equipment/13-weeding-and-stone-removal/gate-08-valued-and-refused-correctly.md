# Gate 08 — Valued and refused correctly

Every crop, storage and implement outlet consumes the same stone, weed and condition truth.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Auction | Condition-priced sale | src/farmbench/engine/machinery.ts#auctionSettlement |
| Resale | No caller-price override | src/farmbench/engine/machinery.ts#resaleValueAtCondition |
| Stone quality | Grade truth at harvest | src/farmbench/engine/soil-grading.ts#stoneQualityFactor |
| Risk view | Bruise-risk disclosure | src/farmbench/engine/soil-grading.ts#stoneBruiseRiskPct |
| Sensitivity | Per-crop dockage gate | src/farmbench/engine/soil-grading.ts#isStoneSensitiveCrop |
| Fouling refusal | Fouled implement refused | src/farmbench/tools/registry/machinery-logistics.ts#implementCleaningGate |
| Spill history | Spill record survives | src/farmbench/engine/machinery.ts#recordMachineSpill |
| Fire refusal | Unsafe output refused | src/farmbench/engine/emergency-response.ts#settleMachineFireCleanup |
| Work-order gate | Activation timing gate | src/farmbench/tools/registry-work-order-activation.ts#weedPassTimingOutcome |
| MISSING — outlet laundering | Feed/donation weaker-outlet parity untraced | MISSING — outlet parity caller |

Verdict: Partially functional — core grading and resale gates are live; weaker-outlet parity is untraced (F-13-12).

Evidence class: source-verified
