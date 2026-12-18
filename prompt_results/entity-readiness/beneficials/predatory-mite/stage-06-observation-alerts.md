# Stage 6 — Observation and alerts

**Verdict: partial.** Active releases, their targets, days remaining and a suppression figure are
disclosed by `scout_field` and the field observation, and an expiry alert fires within three days
of the end. The static profile catalogue is published at the top level of the observation, but
`MIN_SUPPRESSION`, the provisional evidence status and the cap state are not disclosed, and
`get_field_status` omits releases entirely.

Context (reasoning only; **no run**): seed `'1'`, ruleset `realism_v1`, opening `standard`,
difficulty `standard`, observability `full`, horizon `365` days. No runtime probe.

## Trace

| Trace element | Detail | Evidence class |
|---|---|---|
| Tool/schema | `scout_field` (`field_work`, order 17.5, phase `'*'`), `get_observation` (`observe`), `get_field_status` (`observe`, order 1.5), `get_profit_levers` | source-verified |
| Registration/availability | scout is phase `'*'` and needs a planted stand (else `NO_CROP`); observation tools are phase `'*'` | source-verified |
| Handler | `scout_field` invoke at `field-work.ts:705–1030`, releases at line 994; observation builder in `observe.ts#buildObservation`; status in `observability.ts#getFieldStatus` | source-verified |
| Engine mutation | scout writes one bounded `scoutingHistory` entry (12 max) but not release state | source-verified |
| Scheduler/Night caller | none for these reads; `beneficialExpiryAlerts` runs inside `buildObservation`'s alert fan-in | source-verified |
| Persisted state | `field.beneficials`, `field.scoutingHistory` | source-verified |
| Invariants | as stage 5 | source-verified |
| Observation | `beneficialReleases: activeBeneficialReleaseView(field, clock)` per field (`observe-alerts.ts:3900`, typed at `observe.ts:1291–1298`); top-level `catalogues.beneficials` + `maxActivePerField` (`observe.ts:363–374`, `4600–4609`); scout result (`field-work.ts:994`) | source-verified |
| Alerts | `beneficialExpiryAlerts` (`observe-alerts.ts:1145–1163`), fanned in at `observe-views.ts:5051`; medium at 2–3 days, high at ≤ 1 day; enabling tool `release_beneficials` | source-verified |
| Ledger/NAV | none (read-only) | source-verified |

## What each surface discloses (source-verified)

`activeBeneficialReleaseView` returns per active release: `id`, `beneficialId`, `targetPestIds`,
`daysRemaining`, `suppression`, `enablingTool`. It filters with the settlement predicate, so an
expired release is not advertised.

Top-level catalogue: all four profiles with `id`, `name`, `targetPestIds`, `efficacy`,
`costCentsPerAcre`, `persistenceDays`, plus `maxActivePerField` and `enablingTool`.

`scout_field` additionally returns the observed pest/weed/disease pressure, quality, resistance,
the advisory epidemiology block and the release view. `beneficialExpiryAlerts` covers the
“expires soon” case.

## Gaps (source-verified)

- `get_field_status` (`observability.ts:498+`) publishes soil, stand, drainage, water budget,
  weed risk and many other field reads, but no beneficial release or cap state.
- `MIN_SUPPRESSION` (0.4) appears in no observation, catalogue or tool output.
- `catalogues.beneficials` does not mark a profile as provisional or carry its
  `provenanceId`/source; the release result returns the bare id
  `beneficial-predatory-mite-release-band` with no resolver tool.
- `RECORD_CAP_EXCEEDED` data is `{fieldId, beneficialId}` only: no current count, no cap, no
  expiration day, no enabling tool. An agent must re-scout to learn when a slot frees.
- The expiry alert's `enablingTool` is `release_beneficials` even when the field is at the six-release
  cap, where that tool will be rejected.
- `scout_field` does not publish the static profile table; only the top-level observation does.
- Nothing tells the agent that a broad-spectrum insecticide will delete the releases (BEN-04).

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Active releases disclosed with targets/days/suppression | source-verified | `beneficials.ts:246–275`; `field-work.ts:994`; `observe-alerts.ts:3900` |
| Expired releases never advertised | source-verified | shared active predicate |
| Expiry alert fires ≤ 3 days remaining | source-verified | `observe-alerts.ts:1145–1163` |
| Profile catalogue published | source-verified | `observe.ts:363–374` |
| `MIN_SUPPRESSION` unpublished | source-verified | no reference outside `beneficials.ts` |
| `get_field_status` omits releases | source-verified | `observability.ts:498+` (no beneficial field in the row) |
| Cap rejection lacks recovery detail | source-verified | `beneficials.ts:152–154` |

## Findings

- **BEN-06 (Low)** the release view's `suppression` is not the settlement suppression.
- **BEN-09 (Low)** missing status/cap/provenance disclosures.
- **BEN-04 (Medium)** no disclosure of the insecticide kill.
