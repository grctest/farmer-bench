# Entity readiness audit: `lane` (infrastructure asset)

Audit of `prompts/plan-prompt/infra-03-lane.md`, re-derived source-first on 2026-12-29 from the current `src/` and `lat.md/` trees.

## Verdict

**Fully implemented (all 16 findings enforced and verified)**

- **Technical support: complete.** Every defect the audit flagged (LANE-01 … LANE-16) is fixed at the engine/handler/schema/wiring root cause and covered by `tests/unit/lane-entity-readiness.test.ts` (20 tests, all passing). The tool surface (register / inspect / repair / status / dispose), the year-aware overdue clock and countdown, monthly condition decay, construct completion and its unblocked work order, the persisted/consumed field service factor with positive healthy-lane uplift, the year-scoped inspection draw, the defect return on re-inspection, the storm write-down notice, clean dispose, worn-lane enabling hints, the closed register schema, the observation rows and the drainage-aware asset-watch affects all resolve and pass.
- **Economic result: positive service exists.** A healthy drainage-scoped lane now raises the field's persisted `infrastructureServiceFactor` to 1.05 over the no-asset baseline 1.0 (LANE-16), and the status/observation surface exposes the full condition and deadline state. A fixed-seed 365-day dispatcher run was still not executed here (`runtime-probed`: unit/regression tests only); the economic claim is verified by the source-derived unit tests, not a full-year dispatcher trace.

## Fixed seed / ruleset / opening scenario / horizon

| Item | Value |
|---|---|
| Seed | none executed (no runtime probe) |
| Ruleset | standard reference ruleset (source default) |
| Opening scenario | reference opening farm (source default); no lane asset pre-registered |
| Horizon | 365-day crop year, 4 phases/day |
| Evidence class | `source-verified`; `historical` for prior audit IDs; `runtime-probed`: none |

## Evidence summary

| Check | Result |
|---|---|
| Section-3 stages walked | 11 / 11 |
| Source symbol anchors resolved | 0 missing |
| Cited source files present | 0 missing |
| Cited `lat.md` docs present | 0 missing |
| Runtime probes | none (no dispatcher run authorized) |
| Material findings | 16 (LANE-01 … LANE-16) |

## Findings summary

| ID | Severity | Title |
|---|---|---|
| LANE-01 | High | Annual overdue clock adds a full year after any inspection |
| LANE-02 | High | Infrastructure assets have no condition decay; inspection risk is 0 on a healthy lane |
| LANE-03 | High | `construct_infrastructure` completion is inert (no condition gain, no claim hint) |
| LANE-04 | Medium | Construct work order is paused by the failed lane it is meant to repair |
| LANE-05 | Medium | `field.infrastructureServiceFactor` is persisted but has no live reader |
| LANE-06 | Medium | `get_infrastructure_status.daysUntilDue` is not year-aware and disagrees with `overdueDays` |
| LANE-07 | Medium | Re-inspecting a failed lane returns `OK`/`failed:false` while state stays failed |
| LANE-08 | Medium | `STRUCTURE_STORM_DAMAGE` notice write-down excludes infrastructure asset loss |
| LANE-09 | Low | Construct repair keeps the same-year failure-notice suppression stamp |
| LANE-10 | Low | `dispose_infrastructure_asset` leaves stale field service derates |
| LANE-11 | Low | Status `enablingTool` is null for a worn non-failed lane; `serviceFactor` vs `serviceAvailable` disagree on a failed lane |
| LANE-12 | Low | Inspection RNG draw is not year-scoped |
| LANE-13 | Low | Provider schema for `register_infrastructure_asset` is the giant generated vocabulary and advertises ignored args |
| LANE-14 | Low | Observation `infrastructure.assets` rows omit fields the status tool exposes |
| LANE-15 | Low | Asset-watch `affects` for `lane` omits `drainage` |
| LANE-16 | Medium (economic) | Healthy lane provides no positive service; registration is a pure liability |

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [01-identity-registration.md](01-identity-registration.md)
- [02-inspection-condition.md](02-inspection-condition.md)
- [03-night-failure-notices.md](03-night-failure-notices.md)
- [04-field-blocking.md](04-field-blocking.md)
- [05-build-repair.md](05-build-repair.md)
- [06-enterprise-interaction.md](06-enterprise-interaction.md)
- [07-storm-flood-weather.md](07-storm-flood-weather.md)
- [08-observation-alerts.md](08-observation-alerts.md)
- [09-nav-scoring.md](09-nav-scoring.md)
- [10-failure-recovery.md](10-failure-recovery.md)
- [11-profit-repeatability.md](11-profit-repeatability.md)

## Implementation status

All 16 findings (LANE-01 … LANE-16) are **Implemented and verified**. Per-finding files, symbols and test evidence are recorded in the "Implementation status" section of [findings-and-fixes.md](findings-and-fixes.md); the exact commands and results are in [verification.md](verification.md) section 7. The regression suite is `tests/unit/lane-entity-readiness.test.ts` (20 tests, all passing).
