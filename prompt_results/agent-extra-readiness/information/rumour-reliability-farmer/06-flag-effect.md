# Stage 6 — Flag effect

Question: does `knowledgeFlagReduction` change a real risk rate or decision, or is it export-only with no live consumer?

## What works

- `src/farmbench/engine/info-network.ts#knowledgeFlagReduction` is called by `#adjustedRiskRate`, and `adjustedRiskRate(1, info.knowledgeFlags ?? [])` is called by `src/farmbench/tools/registry/info-advice.ts` (line ~567) as one factor of the advice `fidelityMultiplier` (source-verified; this is the only live consumer).
- That multiplier narrows the advice error band and the noise scale, so a flag does change a paid read's precision and can change a price signal's bounded sale multiplier or a frost/storm gate input.

## What is broken or missing

- No risk rate, work order, pest outcome, machinery hazard or settlement path reads `knowledgeFlags`; the only other readers are observation projections (`observe.ts` lines 4152–4155, `_elysia` town board).
- The effect can be unobservable: `adviceObservation` rounds `errorBand` up to 0.25-unit buckets, so a 5–25% fidelity reduction often lands in the same bucket. The fee (2,500–9,000 cents) therefore buys a precision change that may not change any published number.
- `knowledgeFlagReadout.appliesTo: 'advice-fidelity'` is honest, but the tool description and `information-programs.md` phrase it as risk reduction.

## Evidence

- Source-verified: grep for `knowledgeFlags`/`adjustedRiskRate` over `src/farmbench`; `info-advice.ts` line 567; `info-network.ts` lines 627–656.
