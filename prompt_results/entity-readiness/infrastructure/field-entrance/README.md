# Field entrance (infrastructure asset) readiness audit

Entity: the single `field_entrance` infrastructure asset, inspection due every **180 days**.
Fixed evidence setup for every claim: **seed 42, current ruleset, opening scenario
"standard diversified farm", horizon 365 days**. Runtime behaviour is **not
re-probed** (no dispatcher probe was authorized).

## Overall verdict: Partially functional

- **Technical support: Partially functional.** Registration, inspection, seeded
  Night failure, field-work blocking, cash repair, notices and NAV are all wired
  in current source. The `construct`-work-order restoration path is blocked by the
  same failed asset it would repair unless the caller spoofs a different
  `fieldId`, and the general field service derate is persisted but never read.
- **Economic result: Not verifiable.** There is no fixed-seed entity-level
  economics evidence, the opening scenario carries no field entrance, and the drainage
  derate only reaches fields that have tile drainage installed. No profitability
  claim is made.

## Findings summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 3 |
| Low | 7 |

See [[findings-and-fixes]] for ids F-FIELD-ENTRANCE-1..10, [[verification]] for what was and
was not checked, and the stage documents:

- [[stage-01-identity-registration-discovery]]
- [[stage-02-inspection-condition-decay]]
- [[stage-03-night-failure-notices]]
- [[stage-04-field-blocking-work-gating]]
- [[stage-05-build-repair-condition]]
- [[stage-06-enterprise-interaction]]
- [[stage-07-storm-flood-weather]]
- [[stage-08-observation-alerts]]
- [[stage-09-nav-write-down-scoring]]
- [[stage-10-failure-modes-recovery]]
- [[stage-11-profit-invariants-repeatability]]

## Evidence classes

source-verified (primary) · committed-artifact (none used) · runtime-probed (none)
· historical (only used to identify stale prompt notes, never to establish status).
