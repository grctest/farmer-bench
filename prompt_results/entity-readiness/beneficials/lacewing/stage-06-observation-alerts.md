# Stage 6 — Observation and alerts

**Verdict: Partially functional (source-verified). Active releases and their
next enabling tool are disclosed; a threshold pest alert still steers only to
`spray_field` (LW-03).**

## Audited entity and scenario

An active `lacewing` release on a soybean field; seed `lacewing-audit-2026`,
ruleset `realism_v1`, opening `standard`, horizon 365 days. No runtime probe.

## Trace

| Channel | Source | What is published |
|---|---|---|
| Observation catalogue | `src/farmbench/engine/observe.ts#buildObservation` → `catalogues.beneficials` (line 490), surfaced under the v6 `catalogues` block (`observe.ts:6412`) | every profile's `id`, `name`, `targetPestIds`, `targetKind`, `efficacy`, `costCentsPerAcre`, `persistenceDays`, `provenanceId`, `provisional: true`; `maxActivePerField: 6`; `enablingTool: 'release_beneficials'` |
| Per-field observation projection | `observe.ts:6153` → `observe-alerts.ts#fieldDecisionProjection` (lines 4353–4370) | `beneficialReleases` (full active view), `beneficialCap` (`active`, `max`, `remaining`), `beneficialEligibility` per published profile with `eligible`/`reason`/`cropId`, and `strongestBeneficialRelease` |
| Active-release view | `beneficials.ts#activeBeneficialReleaseView` (line 358) | `id`, `beneficialId`, `targetPestIds`, `targetKind`, `daysRemaining`, `untilDay`, `windowTruncated`, `suppression`, `provenanceId`, `provisional`, `consumedLotId`, `enablingTool: 'release_beneficials'` |
| Scouting tool | `src/farmbench/tools/registry/field-work.ts#scout_field` (line 1033) | `beneficialReleases: activeBeneficialReleaseView(field, state.clock)` alongside `pestQuality`, `expectedLossPct`, `recentlyTreated` |
| Expiry alert | `src/farmbench/engine/observe-alerts.ts#beneficialExpiryAlerts` (line 1377), wired into the observation alert fan-in at `observe-views.ts:7614` | alert for releases with `daysRemaining <= 3`, with `enablingTool: 'release_beneficials'`; severity `high` at 1 day, `medium` otherwise; `basis: 'advisory-projection'`, `settlementInput: false` |
| Pest threshold alert | `src/farmbench/engine/pests.ts#pestObservationAlerts` (line 749) | alert with `enablingTool: 'spray_field'` only — no release alternative (LW-03) |
| Opportunity list | `src/farmbench/engine/profit-opportunities.ts` (line 121) | `beneficials` lever advertises `release_beneficials` with `requires: 'cash and a field'` |

## Disclosure coverage

| Required disclosure | Published? | Evidence |
|---|---|---|
| Active releases | yes | `activeBeneficialReleaseView` in observation + scouting |
| Target pests | yes | view `targetPestIds` |
| Days remaining | yes | view `daysRemaining` |
| Suppression factor | yes | view `suppression` (same `beneficialSuppression` factor used by settlement) |
| Next enabling tool | yes | view `enablingTool: 'release_beneficials'`; catalogue `enablingTool`; expiry alert `enablingTool` |
| Profile price/efficacy/persistence | yes | observation `catalogues.beneficials` |
| Eligibility reason per beneficial | yes | `beneficialEligibility` (`NO_ACTIVE_CROP`, `INCOMPATIBLE_BENEFICIAL`, `RECORD_CAP_EXCEEDED`, `RELEASED_TODAY`) |

## Evidence matrix

| Claim | Class | File / symbol |
|---|---|---|
| Static catalogue is published in the observation | `source-verified` | `observe.ts:490`, `:6412` |
| Field observation publishes active releases, cap, eligibility, strongest | `source-verified` | `observe.ts:6153`; `observe-alerts.ts:4353` |
| Scouting publishes the active view | `source-verified` | `field-work.ts:1033` |
| Expiry alert is wired and names the enabling tool | `source-verified` | `observe-alerts.ts:1377`; `observe-views.ts:7614` |
| Pest threshold alert names only `spray_field` | `source-verified` | `pests.ts:749-832` |
| `get_profit_levers` lists the release lever | `source-verified` | `profit-opportunities.ts:121` |

## Required trace summary

| Trace item | Value |
|---|---|
| Public tool / action | `get_observation`, `scout_field`, `get_profit_levers` (read) |
| Exact schema | read-only; existing tool schemas |
| Registration / availability | observation built for every tick; `scout_field` phase-gated |
| Handler | `observe.ts#buildObservation`; `field-work.ts#scout_field`; `observe-alerts.ts#beneficialExpiryAlerts` |
| Engine mutation | `scout_field` records a scouting observation; observation itself is read-only |
| Scheduler / Night caller | observation offered each phase; alert fan-in built every observation |
| Persisted state / invariants | reads `FieldState.beneficials`; no new state |
| Observation / alert | as above |
| Ledger / NAV settlement | n/a |
| Evidence class | `source-verified` (runtime not re-probed) |

## Gaps

- **LW-03 (Medium).** A high `soybean_aphid`/`corn_rootworm` scouting alert
  emits `enablingTool: 'spray_field'` and never mentions `release_beneficials`,
  so an alert-following agent is steered to chemistry even though a compatible
  biological is published.
- `get_field_status` (observability.ts) does not surface `beneficialReleases`;
  the observation and `scout_field` do, so this is a minor omission rather than
  a hidden release.
