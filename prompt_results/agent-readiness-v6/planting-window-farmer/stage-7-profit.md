# Stage 7 — Profit (planting-window farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Not verifiable.**

## Evidence matrix

| Item | Current source / evidence | Evidence class |
|---|---|---|
| Reference-year profitability | Root `README.md`: scripted driver unprofitable on seeds 1–3 (−20,105,289 / −26,548,381 / −13,077,812 cents) | committed-artifact |
| Scoring | `scoring.ts#computeNav` / `#scoreFarmRun` | source-verified |
| Invariants | `state/invariants.ts#assertStateInvariants` | source-verified |
| Yield/replant/coverage economics | `crop-completion.ts#applyCropWorkOrderCompletion` planting fitness, `FINAL_PLANTING_VOID_FACTOR`, `timing-curves.ts#replantTriggered` | source-verified |
| Fixed-seed 365-day persona probe | Not executed | not re-probed |

## Complete trace

- **Technical support:** source-supported. On-time planting yields a higher `calibratedPlantingYieldFactor`, late planting past the final date reduces fitness by 0.7 and voids coverage, and replant triggers consume persisted stand truth. The override (V28-01) is the main source-level exception.
- **Economic viability:** **not verifiable from source alone.** No fixed-seed 365-day dispatcher run was executed for this persona; the committed reference year is unprofitable on seeds 1–3 (committed-artifact) and does not establish timing-strategy profitability. Neither generic reference profitability nor one seed is claimed.
- **Repeatability:** a second equivalent season path cannot be confirmed without a runtime probe; guard paths (rejections, rollback) are source-supported.
- **Terminal state:** `computeNav`/`scoreFarmRun`/`assertStateInvariants` are source-present; terminal invariants not runtime-probed.

**Conclusion:** Technical support partially functional; persona economics not verifiable. No claim of seed-1 or reference profitability for this persona.
