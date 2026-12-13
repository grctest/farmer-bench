# Findings and fixes - deer pressure

All findings are **source-verified** (no runtime probe). Severity counts: 0 Critical, 2 High, 1 Medium, 2 Low.

| ID | Severity | Stage | Summary |
|---|---|---|---|
| DR-01 | High | 6 | `scout_wildlife` charges and reports activation while recording nothing |
| DR-02 | Medium | 5 | Installing a control silently activates the damage seam; payback reads hidden pressure |
| DR-03 | Low | 3 | Threshold applied in the damage path makes damage a step function |
| DR-04 | High | 8 | Payback multiplies daily damage by exposure days (and a fixed crop value), so controls are recommended that cannot repay |
| DR-05 | Low | 6 | No alert for expiring controls or stale observations |

## DR-01 - Scouting charges and reports activation without recording

- Severity: High. Evidence class: source-verified.
- Where: `src/farmbench/tools/registry/wildlife.ts#scout_wildlife` (96-110); `src/farmbench/engine/wildlife.ts#recordWildlifeObservation` (806-812).
- Why: an all-zero draw on an unseamed field deliberately records nothing, but the handler still posts the scouting fee and returns `seamActive: true`, `damageModelActivated: true`. Cash leaves with no state change and the agent believes the damage model is active when it is not.
- Fix: return a `recorded` flag from the engine; skip the ledger post and return `NO_WILDLIFE_DETECTED` with `seamActive: false` when nothing was recorded; derive both flags from the returned state.
- Positive regression: scout a fallow field -> no charge, `NO_WILDLIFE_DETECTED`, `seamActive: false`.
- Negative regression: scout a host crop with a non-zero draw -> one observation, seam created, fee charged once.

## DR-02 - Installing a control silently activates the damage seam

- Severity: Medium. Evidence class: source-verified.
- Where: `src/farmbench/engine/wildlife.ts#installWildlifeControl` (700-733, 766-773); `src/farmbench/tools/registry/wildlife.ts` (115-160).
- Why: `wildlifeFieldFactor` is 1 only while the seam is absent; installing writes the seam, so an unscouted field starts taking hidden-pressure damage. The install description does not disclose activation, and the payback gate falls back to hidden seeded pressure when no fresh observation exists.
- Fix: disclose activation in the description and result (`damageModelActivated`), or require a fresh observation (`SCOUT_REQUIRED`), or do not activate damage from an install alone.
- Positive regression: install on an unscouted field -> the result states whether the model was activated, or the call is refused before cash moves.
- Negative regression: install on a scouted field -> no activation change and the same suppression math.

## DR-03 - Threshold floor creates a damage cliff

- Severity: Low. Evidence class: source-verified.
- Where: `src/farmbench/engine/wildlife.ts#wildlifeFieldFactor` (520-522).
- Why: just below the control break-even pressure damage is exactly zero; just above it is the full `pressure x 0.045`. The control threshold is applied as a biological no-damage band.
- Fix: keep the floor in the purchase decision only, or ramp damage between a biological threshold and the economic one.
- Positive regression: 0.12 -> no damage no recommendation; 0.14 -> `0.14 x 0.045` damage and positive net benefit.
- Negative regression: 0 -> zero damage and factor 1.

## DR-04 - Payback multiplies daily damage by exposure days

- Severity: High. Evidence class: source-verified.
- Where: `wildlife.ts#wildlifeExposureDaysForSpecies` (311-319), `#economicThresholdForSpecies` (322-343), `#wildlifeTreatmentDecision` (345-409) vs `#wildlifeFieldFactor` (506-533).
- Why: the decision uses `pressure x 0.045 x 120` (cap 0.18) while settlement uses `pressure x 0.045` per day averaged by GDD. Deer thresholds are therefore 4x too low at the cap: fence 0.370 (should be >1), repellent 0.132 (should be ~0.526). At the fence threshold the real preventable loss is ~1,299c/acre against 5,200c/acre cost.
- Fix: price from the same per-day damage (drop exposure multiplication or accumulate the damage path over the same window), and use the field's crop value where available.
- Positive regression: decision net benefit equals the settlement-avoided loss, and the fence is only recommended when it exceeds its cost.
- Negative regression: at every pressure the two paths agree on preventable loss.

## DR-05 - No alert for expiring controls or stale observations

- Severity: Low. Evidence class: source-verified.
- Where: `wildlife.ts#wildlifeAlerts` (835-885).
- Why: alerts only fire from a fresh observation at >= 0.3; protection can lapse silently.
- Fix: alert when best active efficacy drops below a band or the observation goes stale, naming the enabling tool.
- Positive regression: a fence near expiry -> expiring alert.
- Negative regression: no seam -> no alerts.
