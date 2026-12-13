# Stage 6 - Observation and alerts

Verdict: **Fully functional** (source-verified; PW-05 Low). Runtime not re-probed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| Scouting | Releases, targets, days remaining, suppression | `beneficialReleases: activeBeneficialReleaseView(field, clock)` | `src/farmbench/tools/registry/field-work.ts` (993); `src/farmbench/engine/beneficials.ts#activeBeneficialReleaseView` (250-279) |
| Next tool | Enabling tool disclosed | `enablingTool: 'release_beneficials'` | `beneficials.ts` (276) |
| Catalogue | Static profiles | `catalogues.beneficials` | `src/farmbench/engine/observe.ts` (321-328) |
| Observation tail | Field block | `beneficialReleases` at 3447 | `src/farmbench/engine/observe-alerts.ts` (3447) |
| Per-target accuracy | Single target, so the first-target projection is exact | `targetPestIds = ['corn_rootworm']` | `beneficials.ts` (41-48, 275) |
| Expiry alert | Proactive notice | None | `observe-alerts.ts` (no beneficial alert) |

## Trace

`scout_field` -> `activeBeneficialReleaseView` -> `{ id, beneficialId, targetPestIds, daysRemaining, suppression, enablingTool }`. Because this species has one target, the first-target projection at `beneficials.ts` 275 is not lossy here (unlike the multi-target lacewing case).

## Findings

### PW-05 - No expiry alert; `daysRemaining` is poll-only (Low)

- Severity: Low. Evidence class: source-verified.
- Where: `src/farmbench/engine/observe-alerts.ts` (3447); `beneficials.ts` (271).
- Why: expiry is visible only by re-scouting; `daysRemaining: 0` is ambiguous.
- Fix: alert at <= 3 days remaining and on expiry; publish `untilDay - day + 1` while active.
- Positive regression: one day left -> alert naming `release_beneficials`.
- Negative regression: no releases -> no alert.

## Regression scenarios

- Positive: release then scout -> one row with the corn rootworm target, positive days remaining, 0.6 suppression.
- Negative: no release -> empty array.
