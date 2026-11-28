# Stage 6 — Flag effect

`knowledgeFlagReduction` has a live caller, but it changes advice fidelity rather than a physical risk rate. **Partial — finding F3.** [source-verified]

- `KNOWLEDGE_FLAG_REDUCTION` map 0.05–0.25 and `knowledgeFlagReduction` (`src/farmbench/engine/info-network.ts:512-528`); `adjustedRiskRate` multiplies a base rate by `(1 - reduction)` for each held flag (`:530-542`).
- Live caller chain: `info-advice.ts:445-454` computes `fidelityMultiplier` including `adjustedRiskRate(1, info.knowledgeFlags ?? [])`; that multiplier scales the advice `noise` (`:465-481`) and narrows `errorBand` via `adviceObservation` (`:482-487`). No other caller of `adjustedRiskRate` exists in `src/farmbench`.
- Therefore the "risk reduction" does **not** reach a pest, injury, yield or work-order rate. It is an advice-confidence bonus, not an export-only helper — the suspected dead seam is half-resolved.
- Design intent: `lat.md/information-programs.md#Advice and rumours` says `knowledgeFlagReduction` "prices what better information removes". [committed-artifact]
