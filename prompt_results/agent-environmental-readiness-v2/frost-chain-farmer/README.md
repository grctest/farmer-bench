# Audit: The frost-chain farmer (v2, original re-analysis)

## Verdict

**Partially ready.** Core gap: arming takes no forecast/target-night input and is priced from the wrong night (`src/farmbench/engine/water-operations.ts:120-165,168-213`), while the harvest-grade gate ignores protection (`src/farmbench/tools/registry-work-order-harvest.ts:228-234`), so the kill → grade → arming → capacity → buffer chain is not consistently creditable.

- **Lens:** full frost chain — stand kill, harvest-grade gates, forecast arming, protection capacity, structural buffer.
- **Method:** read the prompt + root `README.md` + all non-test `lat.md/*.md` docs, then re-derived every finding from current `src/**`. Seed-1 pure-function probes via `node` confirmed the kill threshold is reachable (min tMin −10.9 °C; 92 days ≤ −3 °C); a full dispatcher year could not be re-run (injected `EIO` on `bun` reads of `src/**`, broken typebox path under `node`). No live model provider was used.
- **Scope:** frost decisions only; no general irrigation/drainage/fertility/marketing; home life and succession out of scope.

## Stage documents

| Stage | Doc | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Works |
| 2. Planting gate | [stage-2-planting-gate.md](stage-2-planting-gate.md) | Partial |
| 3. Stand kill | [stage-3-stand-kill.md](stage-3-stand-kill.md) | Partial |
| 4. Harvest-grade gate | [stage-4-harvest-grade-gate.md](stage-4-harvest-grade-gate.md) | Partial |
| 5. Forecast arming | [stage-5-forecast-arming.md](stage-5-forecast-arming.md) | Partial |
| 6. Capacity and buffer | [stage-6-capacity-and-buffer.md](stage-6-capacity-and-buffer.md) | Partial |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | Partial |

## Key docs and symbols

- `lat.md/crops#Planting timing and weather losses`, `lat.md/crops#Yield and harvest`, `lat.md/weather#Weather and climate`, `lat.md/land-water#Water operations`, `lat.md/tool-domains#Work-order tools`.
- `src/farmbench/engine/timing-curves.ts#frostKillFactor` (:208-223); `src/farmbench/engine/agronomy.ts#frostKillGate` (:314-325), kill block (:1051-1065), quality fold (:1204-1208).
- `src/farmbench/engine/water-rights.ts#FROST_TENDER_CROPS` (:762-766), `#frostPlantingGate` (:790+), `#frostProtectionOutcome` (:834-844).
- `src/farmbench/engine/weather.ts#frostHarvestGate` (:1082); `src/farmbench/engine/water-operations.ts#armFrostProtection` (:120), `#advanceWaterOpsNight` (:168).
- `src/farmbench/engine/protected-cultivation.ts#frostBufferC` (:92), `#protectedYieldFactor` (:126).

## What works

Frost kill is now reachable by natural weather and stages real damage into thermal quality; planting and harvest gates genuinely block with `FROST_RISK`; arming charges cash, mutates `frostArms`, and Night resolution writes guard fields that add +3 °C to the kill gate; frost damage and a freeze forecast are observable; `buildProtectedStructure` is a priced NAV-bearing mutation.

## What is broken

No forecast/target-night parameter on arming (and the survival factor is priced from the night just closed, not the protected night); harvest-grade gate drops the protected buffer; `corn` remains off the tender list; capacity is only an invariant crash rather than a tool rejection; protected yield uplift is clipped by the [0,1] quality clamp; no frost-chain counterfactual/driver.

Full ranked evidence and fixes: [findings-and-fixes.md](findings-and-fixes.md).
