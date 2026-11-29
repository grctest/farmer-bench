# Entity readiness — Lacewing (`lacewing`)

Re-run against current `src/` and `lat.md/`. Evidence: **source-verified**, **committed-artifact**, **runtime-probed** (none authorized), **historical** (stale claims only in resolved section).

## Verdict

**Partially functional.** Lacewing is priced, released, capped, suppressed through a live harvest-quality seam, expiring and observed — but eight gaps remain, led by BEN-02 [High]: the persisted input-lot purchase path is unreachable from the public tool surface and no `beneficial:lacewing` catalog product exists. The stale "dead live suppression path" claim does **not** reproduce; that part is resolved.

- **Technical support:** partial — core suppression loop works; lot/provenance/observation gaps remain.
- **Economic viability:** **not verifiable** from source alone (2,200¢/acre charge, 35-day window; no authorized fixed-seed run).

## Persona and evidence frame

- Seed `'farmbench'` default; horizon 365 days / 1 crop year; second season described, not re-run.
- Opening: field with `soybean_aphid` and/or `corn_rootworm` pressure, cash ≥ 2,200¢/acre.
- Ruleset: release instead of a spray; ruleset default. Runtime **not re-probed**.

## Stage index

| Stage | Document | Gate result |
| --- | --- | --- |
| 1 Identity and profile | [stage-01](stage-01-identity-and-profile.md) | Pass with gaps BEN-03, BEN-01 |
| 2 Release action and cost | [stage-02](stage-02-release-action-and-cost.md) | Pass with gaps BEN-02, BEN-09 |
| 3 Suppression math and live seam | [stage-03](stage-03-suppression-math-and-live-seam.md) | Pass with gaps BEN-05, BEN-07 |
| 4 Pest interaction | [stage-04](stage-04-pest-interaction.md) | Pass |
| 5 Expiry and repeatability | [stage-05](stage-05-expiry-and-repeatability.md) | Pass with gap BEN-06 |
| 6 Observation and alerts | [stage-06](stage-06-observation-and-alerts.md) | Pass with gap BEN-04 |
| 7 Failure modes and recovery | [stage-07](stage-07-failure-modes-and-recovery.md) | Pass |
| 8 Profit, invariants, repeatability | [stage-08](stage-08-profit-invariants-and-repeatability.md) | Technical partial; economics not verifiable |
| Findings | [findings-and-fixes](findings-and-fixes.md) | 8 current, 2 resolved/reclassified |
| Verification | [verification](verification.md) | — |

## Current findings at a glance

| ID | Severity | Title |
| --- | --- | --- |
| BEN-02 | High | Persisted input-lot purchase path unreachable from public tool surface |
| BEN-04 | Medium | `scout_field` omits active releases; only `buildObservation` discloses them |
| BEN-07 | Medium | Efficacy-band provenance computed but never exposed |
| BEN-03 | Low | `MIN_SUPPRESSION` floor private and absent from status |
| BEN-09 | Low | Tool description promises a release id the result never returns |
| BEN-01 | Low | Price is per-acre; tool description omits the basis |
| BEN-05 | Low | `lat.md` names `beneficialFieldFactor` as the settlement helper |
| BEN-06 | Low | Release stores no target pest; expired rows pruned |

Resolved/reclassified: stale "beneficialFieldFactor read-only / dead live path" claim; stale High "advertised fixed price is false" reclassified to Low (catalog discloses the basis). See `findings-and-fixes.md`.
