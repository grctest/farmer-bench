# Stage 8 — Evidence and settlement

**Lens audit stage** of the readiness-blind-spot-farmer operational loop. Verdict: FAIL — evidence shows a live but cosmetic readiness slice..

## What works
- `--seed 1` dispatcher run produced a live readiness record and a stable, rebuilt observation across the season.`lat.md/tools.md#Observations` and `lat.md/community-welfare.md#Animal care` are consistent with the shipped reason strings.

## What is broken / missing for an AI agent
- The mechanic is detectable but advisory-only for delegation: no exact chore, due day or enabling tool reaches the agent, so it cannot drive a correct chore decision by itself.

## How to fix
- Implement F1–F4 and update `lat.md/tools.md#Observations` to state exactly which readiness fields are actionable.

## Evidence
- runtime-probed: seed 1 opening and multi-day season via `invokeTool`; `readiness.herdCare[0].due` observed as reserve reasons with no day/tool.
- committed-artifact: `lat.md/tools.md#Observations`.

## Stage verdict
FAIL — evidence shows a live but cosmetic readiness slice.
