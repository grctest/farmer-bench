# Stage 7 — Profit

Question: does a fixed-seed 365-day year reward wetness-aware disease control and punish neglect through yield, or is the pressure cosmetic?

## Evidence

- `source-verified` realization path:
  - `src/farmbench/engine/crop-completion-harvest.ts` (≈1250–1267): for `corn`, `corn_early` and `soybean`, when `stand.infectionPressure > 0`, `diseasePressure = stand.infectionPressure`, `diseaseFactor = diseaseSeverityYieldFactor(diseasePressure, profile.maxYieldLossPct)` and `diseaseGrade = "US No. 2"` when `diseaseFactor < 0.92`.
  - `src/farmbench/engine/yield.ts#diseaseSeverityYieldFactor` (line 464): `1 − pressure × min(1, maxYieldLossPct)`.
  - `src/farmbench/engine/agronomy.ts` (`fieldPestQuality` ≈1785) feeds `diseaseFactor = greenhouseSettlementDiseaseFactor × (1 + 0.5·infectionPressure)` into the daily `pestQuality`; `seasonQualityIndex` (`phenology.ts` 1078) averages the daily pest quality and takes the geometric product across channels, which becomes `cumulativeQuality` and scales realized yield.
  - `src/farmbench/engine/crop-completion-harvest.ts` (≈1477) books `pestSettlementEconomics`; `src/farmbench/engine/pests.ts#pestSettlementEconomics` (line 852) returns the preventable loss and `valueFactor`.
  - `src/farmbench/engine/pests.ts#pestTreatmentDecision` (≈1085) returns the economic threshold where preventable loss covers treatment cost.
- `runtime-probed` (direct engine calls, seed 1 corn, days 105–295):
  - neglect arm: mean daily pest quality **0.8246**, mean infection pressure **0.093** (max 0.48);
  - threshold-timed fungicide arm (spray when pressure ≥ 0.22, 21-day protection ×0.3): mean daily pest quality **0.9534**, mean infection pressure **0.034** (max 0.213).
  - `pestTreatmentDecision` for gray leaf spot at pressure 0.5 and 100,000¢/acre crop value: `economicThreshold 0.256`, `preventableLossCentsPerAcre 5,850`, `treatmentCostCentsPerAcre 3,000`, `netBenefitCentsPerAcre 2,850`, `treat: true`.
- `runtime-probed` (seed 1):
  - a real dispatcher session advanced to **day 104** (the corn planting window) in ~11 minutes; the seed order (`order_input seed-corn 1,340,000`) returned a **PARTIAL_FILL** (1,206,000 of 1,340,000), so the agent must top up as the scripted runner does.
- `source-verified` (the fixed-proxy caveat):
  - `src/farmbench/runner/lifecycle-drivers-environmental.ts` registers `humidity-leaf-wetness-disease-farmer` through `cropLens('humidity-leaf-wetness-disease-farmer', 'growing crops yield', 160, 65, ['dry-canopy', 'disease'])` (≈870), and `cropLens` (line 534) just sets `biologicalYieldPerAcre` on `pairedCropStand` — it never varies leaf wetness, infection pressure, or spray state.
  - `lat.md/precision-agronomy.md#Reachability and shared authorities` confirms the settled path; the docs do not disclose that the lens is a proxy.

## What works

- Disease pressure is genuinely consequential: it lowers the daily `pestQuality` channel, the harvest `diseaseSeverityYieldFactor`, and can drop a corn/soybean lot to US No. 2. Timed fungicide measurably recovers quality in the same engine code.
- The decision economics are a single authority (`pestTreatmentDecision` / `pestSettlementEconomics`), and the agent can read the threshold (within the selected profile).
- A threshold-timed spray beats neglect in the model (≈0.82 → 0.95 mean pest quality on seed 1).

## What is broken / missing for an agent

1. **The published counterfactual is a fixed proxy (High).** The `humidity-leaf-wetness-disease-farmer` lens is `cropLens(..., 160, 65)` that hands two fields pre-set yields. It is not evidence that the wetness/disease loop works, and it will report a "profit" gap that is entirely hard-coded.
2. **Stale pressure at harvest (High).** Because `CropStand.infectionPressure` is never cleared on dry days (Stage 4), the harvest branch may settle a dry-season lot against the last wet-day pressure.
3. **The seed-1 corn pressure is modest (Medium).** Max 0.48 / mean 0.093 means the 0.5 alert never fires, and a full-year profit delta depends on the weak `1 + 0.5p` disease factor; a wetter seed or prior-corn inoculum is needed to exercise it.
4. **No committed fixed-seed probe** for the season-level yield/profit delta; the only evidence is source plus a simplified pure-function simulation.
5. **Partial seed delivery** is easy to trip over: `order_input` returns `PARTIAL_FILL`, so a naive plant call fails `INSUFFICIENT_INVENTORY`.

## How to fix

- Replace the `cropLens` entry with a disease-lens transform that seeds `cropStand.infectionPressure` / `leafWetnessHours` (or a completed fungicide) and lets `fieldPestQuality` + `diseaseSeverityYieldFactor` settle; alternatively mark the lens `proxy: true` in the published artifact so it is not read as wetness evidence.
- Fix the telemetry clearing (Stage 4) before using the lens for profit claims.
- Add a deterministic season fixture (fixed seed `1`, corn on `F-001`, sprayed vs unsprayed) asserting harvest yield and grade differences.

## Verdict for the stage

**Mechanics reward disease control; the profitability proof is a proxy.** The yield channel is real and connected, but the lens counterfactual and the stale pressure defect undercut any claim of a fully verified profit result.
