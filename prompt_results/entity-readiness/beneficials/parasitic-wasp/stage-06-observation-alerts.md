# Stage 6 - Observation and alerts

**Scenario:** seed `wasp-audit-2026`, standard ruleset, corn on `F-001`, one active wasp release with 20 days left, then 3, then 1. Not run.
**Verdict:** partial. Active releases are disclosed with id, targets, days remaining and a suppression number, and an expiry alert names the release tool. The disclosed suppression is not the settlement factor, the efficacy band is published without its provisional label/provenance, and the paid scouting visit does not carry the release view at all.

## Evidence matrix

| Gate | Result | Evidence class | Exact source symbol |
|---|---|---|---|
| Observation publishes the beneficial catalogue | pass | source-verified | `observe.ts#buildObservation` 363-374, emitted at 4601 with a validated `enablingTool` |
| Field view publishes active releases | pass | source-verified | `observe-alerts.ts#fieldDecisionProjection` 3900; schema `observe.ts` 1290-1298 |
| `scout_field` publishes active releases | pass | source-verified | `field-work.ts#scout_field` 994 |
| Active-only predicate shared with settlement | pass | source-verified | `activeBeneficialReleaseView` 257-259 uses `isActiveBeneficialRelease` |
| Days remaining | pass | source-verified | 267 (`untilDay - day + 1`) |
| Target pests | pass | source-verified | 266 (`profile.targetPestIds`) |
| Suppression equals settlement | fail | source-verified | view 268-272 calls `beneficialFieldFactor(field, clock, target[0])`; settlement adds active-pest/stage narrowing (`agronomy.ts` 1715-1741). The view's doc comment (242-245) says it is the same factor settlement uses. |
| Next enabling tool | pass | source-verified | `enablingTool: 'release_beneficials'` (272, 1158) |
| Expiry alert | pass | source-verified | `observe-alerts.ts#beneficialExpiryAlerts` 1146-1163, fanned in at `observe-views.ts` 5051; severity high at <= 1 day, medium at <= 3 |
| Provisional label / provenance on the band | fail | source-verified | catalogue rows 364-371 carry no `provisional` flag or `provenanceId`; provenance is returned only by the release handler (`field-work.ts` 1783) |
| Paid scouting visit discloses releases | fail | source-verified | `src/farmbench/tools/registry/info-economy.ts#scout_field_visit` (628) -> `scouting.ts#createScoutingRecord` publishes pressure values only |

## Complete trace

| Layer | Observed | Exact source symbol | Evidence class |
|---|---|---|---|
| Tool/schema | reads: `get_observation`, `scout_field`, `get_field_status`, `scout_field_visit` | `field-work.ts` 994; `observe-alerts.ts` 3900; `info-economy.ts` 628 | source-verified |
| Registration/availability | `scout_field` phase `*`; observation top-level catalogue always present | `registry.ts#availableToolsForState` | source-verified |
| Handler | scouting walk writes one scouting-history entry and returns the release view | `field-work.ts` 902-1026 | source-verified |
| Engine mutation | read-only observation; `scout_field` does mutate `scoutingHistory` | `field-work.ts` 942-955 | source-verified |
| Scheduler/Night caller | observation rebuilt per round | `observe.ts#buildObservation` | source-verified |
| Persisted state/invariants | releases are read from `field.beneficials` | `field-state.ts` 217 | source-verified |
| Observation | catalogue, field view, scout view, expiry alert | as above | source-verified |
| Ledger/NAV settlement | none (advisory reads) | - | - |

## Findings touched

- **WSP-04 (Medium):** the field/scout `suppression` number is the crop-relevance-only factor, not the settlement factor; it is also named `suppression` although it is the *remaining damage multiplier* (0.6 means 40% suppression, not 60%). Fix: project a named `damageMultiplier` plus `suppressionPct = 1 - factor`, and compute it through the same `fieldPestSuppression(field, cropId, clock, activePestIds)` call settlement uses.
- **WSP-06 (Medium):** the catalogue and release views omit `provisional: true` and `provenanceId`, so a 0.4 band reads as calibrated. Fix: add both to the catalogue row and the active-release view, derived from `beneficialProvenanceId`.
- **WSP-13 (Low):** the paid `scout_field_visit` does not include `beneficialReleases`, while the free walk does; the two scouting surfaces disagree.
- Expiry alert recovery is adequate: stable id `beneficial:<field>:<release>`, severity escalation and the release tool named.
