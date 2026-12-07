# Stage 4 - Economic threshold

Does `economicThresholdPressure` actually feed a treatment decision?

**Verdict: Fully functional.**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | yes | used by `economicThresholdForSpecies` (`src/farmbench/engine/wildlife.ts:322-339`) |
| Reachable | yes | control purchase and damage gating |
| Executed | yes | `wildlifeTreatmentDecision` (`wildlife.ts:378-383`) and `wildlifeFieldFactor` (`:524`) |
| Effective | yes | `treat` requires pressure >= threshold and positive net benefit (`wildlife.ts:391`) |
| Observable | yes | `economicThreshold`, `netBenefitCentsPerAcre` (`tools/registry/wildlife.ts:223-226`, `:253-257`) |
| Settled/durable | yes | payback gate enforced by default on purchase (`wildlife.ts:684-686`) |
| Repeatable | yes | deterministic |

## Trace

- `economicThresholdPressure` returns `cost / (cropValue * maxLoss * efficacy)`, clamped 0..1 (`src/farmbench/engine/pests.ts:1022-1059`).
- Also live in the generic pest decision: `pestTreatmentDecision` calls it (`pests.ts:996-1001`).
- Wildlife uses it for a species floor (`wildlife.ts:330-338`), a per-control treatment decision (`:378-383`), a damage skip below threshold (`:524-525`), and the tool's purchase gate (`installWildlifeControl` with `requireEconomicPayback`, `:677-686`; tool default `advisoryOnly !== true`, `tools/registry/wildlife.ts:140`).
- Docs: `lat.md/precision-agronomy.md:9`, `:51`.
- Evidence class: source-verified.

## What works

The threshold is consulted by real spray/control decisions, not merely published.
