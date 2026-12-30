# Stage 6 — Observation and alerts

**Verdict: Partial — active release state, suppression and expiry are
disclosed; the pest-threshold alert steers to `spray_field` and never offers
`release_beneficials`.**

## Scouting and field observation

`scout_field` (`src/farmbench/tools/registry/field-work.ts:708`) returns the
per-field release view at `field-work.ts:1033`:

```
beneficialReleases: activeBeneficialReleaseView(field, state.clock)
```

`activeBeneficialReleaseView` (`beneficials.ts:358`) publishes, per active
release: `id`, `beneficialId`, `targetPestIds`, `targetKind`, `daysRemaining`,
`untilDay`, `windowTruncated`, `suppression`, `provenanceId`, `provisional`,
`consumedLotId`, and `enablingTool:'release_beneficials'`. Expired releases are
filtered out by the same active predicate used in settlement.

`buildObservation` also publishes, via `fieldDecisionProjection`:

| Field | Source | Class |
|---|---|---|
| `beneficialReleases` | `observe-alerts.ts:4353` | `source-verified` |
| `beneficialCap` (`active`, `max`, `remaining`) | `observe-alerts.ts:4354`; `beneficialCapSummary`, `beneficials.ts:265` | `source-verified` |
| `beneficialEligibility` (per beneficiary, with refusal reason) | `observe-alerts.ts:4357`; `beneficialFieldEligibility`, `beneficials.ts:324` | `source-verified` |
| `strongestBeneficialRelease` | `observe-alerts.ts:4364`; `strongestBeneficialRelease`, `beneficials.ts:286` | `source-verified` |
| Static catalogue with efficacy, cost, persistence, provenance, `enablingTool` | `observe.ts:490-503` | `source-verified` |
| Static catalogue in the observation tail | `observe.ts:4271-4280` | `source-verified` |

The field observation is assembled from `fieldDecisionProjection` at
`observe.ts:6153`, so the release state is not hidden from an agent that reads
the observation or calls `scout_field`.

## Alerts

| Alert | Evidence | Class |
|---|---|---|
| Expiry alert within 3 days | `beneficialExpiryAlerts` (`observe-alerts.ts:1377`) emits `beneficial:<field>:<releaseId>`, severity `high` at `daysRemaining <= 1`, `enablingTool:'release_beneficials'`; wired into `buildObservationTail` (`observe-views.ts:7614`) | `source-verified` |
| Pest threshold alert | `pestObservationAlerts` (`pests.ts:749`) raises `pest:threshold:<field>:<profile>` at pressure above the economic threshold | `source-verified` |
| Alert enabling tool | `pestObservationAlerts` hard-codes `enablingTool: 'spray_field'` (`pests.ts:815-820`) — it never mentions `release_beneficials` as the benign alternative (PW-01) | `source-verified` |
| Next-step for an expiry | The expiry alert's `enablingTool` is `release_beneficials` (a repeat), while the true next step for a scouting read is `scout_field`; no `scout_field` hint is attached | `source-verified` |

## Hidden-state check

- There is no hidden release state: every release is in
  `field.beneficials`, and the budget, cap and eligibility are computed from
  state, not caller input.
- The static catalogue publishes the 2,600 ¢/ac band, persistence and
  `provisional: true`; the observation emits the provenance id.
- Rejection payloads are minimal (`{fieldId, beneficialId}`) and do not name a
  recovery tool or the valid ids (PW-09).

## Outcome

| Gate | Result |
|---|---|
| Observation discloses active releases | pass |
| Discloses target pest and days remaining | pass |
| Discloses suppression used by settlement | pass |
| Discloses next enabling tool | partial — release result yes; threshold alert no (PW-01) |
| Expiry surfaced | pass |
| Hidden release | none found |
