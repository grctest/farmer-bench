# Stage 6 - Observation and alerts

**Verdict: Partial** (source-verified). Releases are not hidden, but their published suppression and confidence do not match settlement.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Static catalogue is in the top-level observation | `src/farmbench/engine/observe.ts#buildObservation` `catalogues.beneficials` (lines 363-374), with `maxActivePerField` and `enablingTool` | source-verified |
| Active releases are on the field observation | `src/farmbench/engine/observe-alerts.ts` line 3900 -> `activeBeneficialReleaseView` | source-verified |
| Scouting discloses active releases, targets, days remaining, suppression and the next tool | `src/farmbench/tools/registry/field-work.ts` line 994; `activeBeneficialReleaseView` fields `id`, `beneficialId`, `targetPestIds`, `daysRemaining`, `suppression`, `enablingTool` | source-verified |
| Expiry alerts fire at <= 3 days, high at <= 1 day | `src/farmbench/engine/observe-alerts.ts#beneficialExpiryAlerts` lines 1145-1163; wired at `observe-views.ts` line 5051 | source-verified |
| Alerts are labelled advisory, not settlement input | `basis: 'advisory-projection'`, `settlementInput: false` on the alert | source-verified |
| The release view's suppression is not the settlement aggregate | `activeBeneficialReleaseView` uses `beneficialFieldFactor(field, clock, targetPestIds[0])` | source-verified |
| The provisional band is not disclosed on either surface | catalogue rows carry no provisional/confidence/provenanceId; the release result carries an opaque `provenanceId` only | source-verified |
| `provenanceId` cannot be resolved by a read tool | no registered tool accepts a constant id; `evidenceStatusReport` publishes aggregate counts and status lists that exclude provisional ids (`src/farmbench/catalog/evidence-status.ts` lines 65-97) | source-verified |
| Expiry alert's enabling tool is the release tool | line 1158 | source-verified |

## Trace

- **Tool/schema:** `get_observation`, `get_field_status`, `scout_field`.
- **Registration/availability predicate:** observe tools are phase `'*'`; `scout_field` is phase `'*'`.
- **Handler:** `observeToolEntries` -> `buildObservation`; `fieldWorkToolEntries` scout handler.
- **Engine mutation:** none (observations).
- **Scheduler/Night caller:** alerts are rebuilt each observation; no persisted notice is minted by the expiry alert.
- **Persisted state/invariants:** reads `field.beneficials` and `clock`.
- **Observation:** catalogue, `beneficialReleases`, expiry alert.
- **Ledger/NAV settlement:** none (advisory).
- **Exact source symbol:** `activeBeneficialReleaseView`, `beneficialExpiryAlerts`, `buildObservation`.
- **Evidence class:** source-verified.

## Findings

- **BEN-M1 (Medium):** the 0.35 efficacy / 1,800¢ / 30-day band is a low-confidence provisional estimate, but the agent-visible catalogue presents it as an ordinary profile and the release result's `provenanceId` cannot be resolved anywhere. The agent cannot tell provisional from calibrated. Fix: publish `provisional: true`, `confidence: 'low'` and the `provenanceId` on each catalogue row and on the release result, and include provisional ids in a resolvable readout (e.g. `evidenceStatusReport.provisional`).
- **BEN-M2 (Medium):** the release result and view report 0.65 regardless of the target's active/susceptible state, while settlement applies 0.65 only when the aphid is among the narrowed pressured pests. Fix: one shared `beneficialSuppressionForField(field, cropId, clock, stage)` used by settlement, the release result, scouting and the alert, plus `targetActive`/`nextWindow` fields.
- **BEN-L4 (Low):** first-target-only suppression for multi-target profiles.
- **BEN-L5 (Low):** stale `lat.md` wording (see findings-and-fixes).
