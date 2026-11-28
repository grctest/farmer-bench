# Stage 3 — Advice observation — advice-rumour-price-signal farmer

**Status: WORKS — seeded noisy signal with published bias and band.**

## What works
- `adviceObservation` (`engine/info-network.ts:315-354`) pulls the reported value toward source bias with noise scaled by `(1 − accuracy)`, rounds to two decimals and publishes a coarse band in 0.25-unit buckets that never reveals hidden truth (`MIN_ADVICE_ERROR_BAND_MULTIPLIER = 0.15`). (**source-verified**)
- Probe: analyst source (accuracy 0.6, bias 0.1), truth 500, noise 0.5 → `value 650, errorBand 487.5, accuracy 0.6, bias 0.1, conflictOfInterest false`. (**runtime-probed**)
- `get_advice` captures noise at request time and `advanceAdviceNight` re-derives the delivered band with the captured fidelity (`engine/market-advice.ts`, `tools/registry/info-advice.ts`). (**source-verified**)

## Broken / missing
- The immediate read is explicitly `decisionUsable:false`; only the lag-delivered `signalRef` can move a sale. An agent must wait and retain references, which the 3-day freshness window enforces (`ADVICE_SIGNAL_FRESHNESS_DAYS = 3`). (**source-verified**)

## Fix
- No functional change required; document the staged-delivery contract clearly in the tool description (already present).

## Evidence
- `engine/info-network.ts#adviceObservation`, `#MIN_ADVICE_ERROR_BAND_MULTIPLIER`; `engine/market-advice.ts#advanceAdviceNight`; `tools/registry/info-advice.ts#infoAdviceToolEntries`.
- Design anchor: `lat.md/information-programs.md#Advice and rumours`.
