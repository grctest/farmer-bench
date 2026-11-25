# Stage 2 — Source table

The published source table must carry genuine accuracy, bias and lag values that influence the signal. Current source passes this stage: the table is real, lookup is strict, and — new since v1 — source quality is folded into the live fidelity multiplier.

## What works

- `PUBLISHED_ADVICE_SOURCES` (`src/farmbench/engine/info-network.ts:48-129`) defines eight sources with concrete values (e.g. `extension_bulletin` accuracy 0.78/bias 0.02/lag 3; `crop_consultant` 0.86/0.12/1 with `sellsRecommendation:true`; `market_analyst` 0.60/0.10/1 at 50,000¢).
- `adviceSource` throws on an unknown id (`info-network.ts:132-140`), so a provider cannot invent a source.
- `adviceQualityMultiplier` (`:350-358`) combines `adviceBiasScore` (`:331-336`) and `adviceConflictDiscount` (`:339-342`) into a bounded [0.15, 1] multiplier; this is **live** at `src/farmbench/tools/registry/info-advice.ts:143`, so a biased/conflicted source widens the actual noise instead of merely printing a flag. [[lat.md/information-programs#Advice and rumours]]

## What is broken or missing for an AI agent

- The table is explicitly labelled "provisional and unverified" (`info-network.ts:41-46`) and no `info`/`advice`/`rumour` calibration domain validates the published accuracies against realized error (`src/farmbench/validity/calibration.ts:309-732`). The agent is told to weigh numbers the benchmark never checks.
- The discount is applied to *noise*, not to a reservation price or position size; a conflicted agronomist cannot change any executed sale (Stage 6).
- `get_advice` echoes `accuracy`/`bias`/`conflictOfInterest`/`observationFidelity` (`info-advice.ts:265-270`) but not the computed quality multiplier's contribution, so the agent cannot see how much the conflict cost it.

## How to fix

Add an `info` calibration domain with per-source accuracy/bias bands evaluated on fixed seeds and a metamorphic relation asserting a higher-quality source has lower expected error; expose `sourceQualityMultiplier` in the read result and, once Stage 6 lands, apply it to the signal-backed decision. [[lat.md/validity#Calibration and performance]]

## Evidence

- `src/farmbench/engine/info-network.ts:41-46,48-129,132-140,331-358`; `src/farmbench/tools/registry/info-advice.ts:143,265-270`.
- `src/farmbench/validity/calibration.ts:309-732` (no info domain).
- Probe unavailable; values read directly from current source.
