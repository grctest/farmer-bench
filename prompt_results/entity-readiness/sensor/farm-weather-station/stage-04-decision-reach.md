# Stage 4 — Decision reach

Verifies station readings change at least one real decision, not just a prompt string.

| Claim | Evidence | Class |
|---|---|---|
| Forecast-skill/advice read | `info-advice.ts:464-475` folds `weatherSensorMultiplier` into the published fidelity multiplier for a paid weather read | source-verified |
| Observation view | `observe.ts:528` uses the station multiplier for weather fields in `buildObservation` | source-verified |
| Imagery noise | `imagery.ts:171-177` tightens image noise from the station multiplier | source-verified |
| Scouting multiplier | `field-work.ts:555` uses `scoutingSensorMultiplier` for moisture focus | source-verified |
| Prompt effect is indirect | `providers/prompt.ts#buildDayPrompt:350` embeds the observation snapshot; no direct station field exists — WST-03 | source-verified |

**Trace:** station → `weatherSensorMultiplier` → advice band / observation / imagery noise → agent decisions.
**Verdict:** PASS with WST-03 (documentation precision, not a mechanic gap).

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **decision reach**, the current source is partially functional: `engine/info-sensors.ts#publishedSensorNoiseMultiplier/#duplicateActiveSensor/#sensorResidualCents/#marketSensorMultiplier`, `engine/info-subscriptions.ts#pruneExpiredSubscriptions/#hasActiveSubscription`, `engine/automation-assets.ts#sellAutomationAsset`, `engine/sensor-irrigation.ts:58`, `engine/scoring.ts#computeNav`, `engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS`. The open item on this stage is MD-01/YM-02 (Duplicate active-sensor installs are not refused). No runtime provider or full test suite was run.
