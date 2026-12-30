# Stage 6 — Observation and alerts

**Stage verdict: Partially functional (source-verified; runtime not re-probed).**
Active releases, targets, days remaining, settlement suppression, provenance and
the next enabling tool are all disclosed through observation and scouting. The
high-pressure pest alert, however, only names `spray_field` and never offers
`release_beneficials` (P-07).

## Audited entity and scenario

`predatory_mite` on soybean, seed `predatory-mite-audit-2026`, ruleset
`realism_v1`, opening `standard`, horizon 365 days.

## Disclosure trace

1. **Global catalogue.** `src/farmbench/engine/observe.ts#buildObservation`
   (line 490) publishes `catalogues.beneficials` for every
   `BENEFICIAL_PROFILES` row — including `predatory_mite` with
   `targetPestIds: ['two_spotted_spider_mite']`, `efficacy: 0.25`,
   `costCentsPerAcre: 2000`, `persistenceDays: 28`, `provenanceId`,
   `provisional: true`, plus `maxActivePerField: 6` and
   `catalogues.enablingTool: 'release_beneficials'`.
2. **Per-field projection.** `observe-alerts.ts#fieldDecisionProjection`
   (line 3856) supplies `beneficialReleases`, `beneficialCap`,
   `beneficialEligibility` (per beneficial, with a named refusal reason) and
   `strongestBeneficialRelease`; `observe.ts:6153` spreads it into each field
   (`fields[].beneficialReleases`).
3. **Active release view.** `beneficials.ts#activeBeneficialReleaseView`
   (line 358) returns for each active release: `id`, `beneficialId`,
   `targetPestIds`, `targetKind`, `daysRemaining`, `untilDay`,
   `windowTruncated`, `suppression` (settlement factor), `provenanceId`,
   `provisional`, `consumedLotId`, `enablingTool: 'release_beneficials'`.
4. **Scouting.** `field-work.ts#scout_field` (line 1033) returns the same
   `beneficialReleases` array plus `pestQuality` computed with
   `beneficialFieldFactor` (line 799) and `epidemiology` advice.
5. **Expiry alerts.** `observe-alerts.ts#beneficialExpiryAlerts` (line 1377)
   emits an alert when `daysRemaining <= 3` (high at 1 day, else medium) with
   `enablingTool: 'release_beneficials'`; wired into the observation alert
   fan-in at `observe-views.ts:7614`.
6. **Release response.** The `release_beneficials` success payload returns
   `releaseId`, `lotId`, `provenanceId` and the target-based `suppression`
   (`field-work.ts:1924-1945`), but **not** `untilDay`/`daysRemaining` (P-05).

## Gap: threshold alerts steer to chemistry (P-07)

`src/farmbench/engine/pests.ts#pestObservationAlerts` (line 749; wired at
`observe-views.ts:7640`) raises a pest-threshold alert for a field whose
scouted pressure exceeds the economic threshold with a hard-coded
`enablingTool: 'spray_field'` (line 819). It does not consult
`BENEFICIAL_PROFILES` or `cropRelevantPestIds` to offer
`release_beneficials`. For a soybean field carrying `two_spotted_spider_mite`
or `soybean_aphid` pressure, the alert intentionally omits the biological
alternative; the agent has to discover it from the beneficial catalogue or
`beneficialEligibility` instead.

## Acceptance checks

| Requirement | Source result |
|---|---|
| Scouting discloses active releases | yes — `scout_field` line 1033 |
| Target pests disclosed | yes — `targetPestIds` on each view row |
| Days remaining disclosed | yes — `daysRemaining` (`untilDay - day + 1`) |
| Settlement suppression disclosed | yes — `suppression` on each row |
| Next enabling tool disclosed | yes per row (`release_beneficials`), catalogue, expiry alert |
| Hidden release is agent friction | no — active releases are discoverable in scouting and observation |
| Threshold alert offers the biological alternative | no — `spray_field` only (P-07) |
| Release response reports expiry | no — `untilDay` absent (P-05) |

## Evidence matrix

| Claim | Class | File / symbol |
|---|---|---|
| Observation catalogue publishes the profile | `source-verified` | `src/farmbench/engine/observe.ts:490-506` |
| Per-field release view + cap + eligibility | `source-verified` | `observe-alerts.ts#fieldDecisionProjection` (4353-4370); spread at `observe.ts:6153` |
| Active view fields (targets, days, suppression, provenance, enabling tool) | `source-verified` | `beneficials.ts#activeBeneficialReleaseView` (358-408) |
| Scouting returns beneficial releases | `source-verified` | `field-work.ts:1033` |
| Expiry alerts are emitted and wired | `source-verified` | `observe-alerts.ts#beneficialExpiryAlerts` (1377); `observe-views.ts:7614` |
| Pest threshold alerts hard-code `spray_field` | `source-verified` | `pests.ts` (819, 1371-1404) |
| Committed test asserts observation exposure | `committed-artifact` | `tests/unit/crossfixes-observation.test.ts` (beneficial releases on fields), `tests/unit/engine/beneficial-expiry-alert.test.ts` |

## Required trace summary

| Trace item | Value |
|---|---|
| Public tool / action | `get_observation`, `scout_field` (read); `release_beneficials` (write) |
| Exact schema | read tools; release schema as stage 2 |
| Registration / availability | observation reads are `phase: '*'`; scouting `phase: '*'` |
| Handler | `observe.ts#buildObservation`; `field-work.ts#scout_field` |
| Engine mutation | none for observation; scouting writes `scoutingHistory` only |
| Scheduler / Night caller | `buildObservation` runs in the observation tick system; alert fan-in in `observe-views.ts` |
| Persisted state / invariants | reads `FieldState.beneficials` and inventory lot ids |
| Observation / alert | see disclosure trace above |
| Ledger / NAV settlement | no direct cash effect from observation |
| Evidence class | `source-verified` |
