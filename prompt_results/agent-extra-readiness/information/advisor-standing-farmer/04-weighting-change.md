# Stage 4 — Weighting change

**Question:** does changing a standing band actually change the advice weighting, not just the displayed text?

## What works

- Within `advisorAdvice`, changing the band changes `STANDING_WEIGHT` and the qualifier line (`advisories.ts:69-96`) — the weighting value genuinely changes. **[source-verified]**

## What is broken / missing

- **F1 (MEDIUM, residual):** the weighting changes only the advice *text*. The caller supplies only cash (Stage 2), and no downstream consumer reads `standingWeight` to alter a recommendation the agent acts on. `lat.md/information-programs.md#Advice and rumours` describes source accuracy/bias/conflict weighting (`adviceQualityMultiplier`), which is a separate authority from standing. So "standing changes the recommendation you act on" is not true on the live path. **[source-verified]**

## How to fix

- Publish `standing` and `standingWeight` in `get_advice` (F3) and have the advice consumer apply the weight to a concrete recommendation (e.g. a spending bound on an `enablingTool`), recording the basis so a band change is observable in `get_field_status`.
