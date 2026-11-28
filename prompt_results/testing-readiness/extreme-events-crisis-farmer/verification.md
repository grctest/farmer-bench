# Verification log — extreme-events crisis

All entries produced in this re-audit against the current tree.

| Check | Method | Result | Evidence |
|---|---|---|---|
| `stageForTick` callers | grep of `src/` | none | source-verified |
| `assessWorkWindow` callers | grep of `src/` | observability only | source-verified |
| `scoreEventResponse` callers | grep of `src/` | `emergency-response.ts:68` only | source-verified |
| conduct/scoring event dimension | grep of `conduct.ts`/`scoring.ts` | none | source-verified |
| `stockOutImpact` / `crustingStandFactor` | grep of `src/` | definitions only | source-verified |
| Incident tool data fields | source read | `remainingActions`, `deadlineDay`, `lossPerDayCents` present | source-verified |
| Disaster-aid codes | source read | distinct codes present | source-verified |
| Extreme packs armed | source read | catalog 36 events, 8 extremes | source-verified |
| Reference seeds | checked-in JSON | 1–3 unprofitable | committed-artifact |

Provider-free; no workspace file outside the eight assigned folders modified.
