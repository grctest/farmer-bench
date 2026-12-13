# Stage 6 - Observation and alerts

Verdict: **Partially functional** (source-verified; LW-05, LW-06 Low). Runtime not re-probed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| Scouting | Active releases, targets, days remaining, suppression | `beneficialReleases: activeBeneficialReleaseView(field, clock)` | `src/farmbench/tools/registry/field-work.ts` (993); `src/farmbench/engine/beneficials.ts#activeBeneficialReleaseView` (250-279) |
| Next tool | Enabling tool disclosed | `enablingTool: 'release_beneficials'` per row | `beneficials.ts` (276) |
| Catalogue | Static profiles discoverable | `catalogues.beneficials` | `src/farmbench/engine/observe.ts` (321-328) |
| Observation tail | Field block carries releases | `beneficialReleases` at the field level | `src/farmbench/engine/observe-alerts.ts` (3447) |
| Per-pest accuracy | Suppression attributed to the right target | Row computes suppression for `targetPestIds[0]` only | `beneficials.ts` (275) |
| Expiry alert | Proactive notice | None | `observe-alerts.ts` (no beneficial alert) |

## Trace

`scout_field` -> `activeBeneficialReleaseView` -> `{ id, beneficialId, targetPestIds, daysRemaining, suppression, enablingTool }`. The row publishes the full target list but a single suppression number derived from the first target. With one lacewing release the number is 0.7 for either target, so the error is invisible; with mixed releases targeting different guilds the row can report another release's pest suppression (e.g. lady beetle 0.65 for aphid) under lacewing's row, while the corn rootworm suppression is 0.7.

## Findings

### LW-05 - No expiry alert; `daysRemaining` is poll-only (Low)

- Severity: Low. Evidence class: source-verified.
- Where: `src/farmbench/engine/observe-alerts.ts` (3447 field block); `beneficials.ts` (271).
- Why: expiry is visible only by re-scouting, and `daysRemaining: 0` is ambiguous between the last active day and expiry.
- Fix: alert at <= 3 days remaining and on expiry; publish `untilDay - day + 1` while active.
- Positive regression: one day left -> alert naming `release_beneficials`.
- Negative regression: no releases -> no alert.

### LW-06 - Suppression is reported for the first target only (Low)

- Severity: Low. Evidence class: source-verified.
- Where: `src/farmbench/engine/beneficials.ts#activeBeneficialReleaseView` (275).
- Why: a corn lacewing release reports the soybean-aphid factor, not the corn-rootworm factor; with mixed releases the row can attribute another release's efficacy to this one.
- Fix: return a per-target map `{ pestId: suppression }` computed from this release's own efficacy, or compute `Math.max(...targetPestIds.map(...))` with the pest id labelled.
- Positive regression: lady-beetle + lacewing on soybean -> lacewing row reports 0.7 for its own targets, not 0.65.
- Negative regression: unknown profile -> suppression 1 and empty targets, never a fabricated factor.

## Regression scenarios

- Positive: release then scout -> one row with both targets, positive days remaining, enabling tool.
- Negative: no release -> empty array.
