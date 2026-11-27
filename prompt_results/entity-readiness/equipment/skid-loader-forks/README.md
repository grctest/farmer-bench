# Skid loader pallet forks — individual-entity readiness audit (index)

## Audit frame (declared, not executed)

- **Entity:** `skid_loader_forks` (Skid loader pallet forks), 1.2 m working width, 165,000¢ new / 82,500¢ used / 4,400¢ per month lease. Catalog-distinct T1 machine, not a caller label on `skid_loader`.
- **Persona:** an agent playing one 365-day season whose goal includes acquiring, mounting, using, maintaining and reselling this attachment.
- **Seed:** `1` (declared only); **ruleset:** `standard`; **opening scenario:** shipped standard opening fleet (no loader/attachment), year 0 day 1; **horizon:** 365 days / 1,460 ticks.
- **Authorization:** no dispatcher probe, `bun test`, full check chain or live provider was run. Claims are **source-verified** or **committed-artifact**; none are runtime-probed.

## Overall verdict

**Partially functional.**

- **Technical support: partially functional (source-verified).** Catalog, acquisition, mount, construct completion, wear/service, observation and resale/NAV have live handlers and engine callers. The attachment-specific construct gate cannot be expressed through the public `start_work_order` schema.
- **Economics: not verifiable** — no fixed-seed per-attachment profit evidence.

## Top findings

| ID | Severity | Summary |
|---|---|---|
| FRK-01 | High | `start_work_order` schema omits `requiredAttachmentId`/`attachmentKind`, so the fork-specific construct gate is unreachable at dispatch. |
| FRK-02 | Medium | `configure_machine` refuses a loader attachment without explicit operation or live bound order. |
| FRK-03 | Medium | No entity-specific economics/repeatability evidence. |
| FRK-04 | Low | Each attachment gets its own stamped 70 L tank; shared-loader-tank premise is stale. |
| FRK-05 | Low | "Handling fixed-asset materials" has no distinct operation; catalog exposes only generic `construct`. |

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity and catalog | `stage-01-identity-catalog.md` | Functional |
| 2 Acquisition and distinctness | `stage-02-acquisition-distinctness.md` | Functional |
| 3 Configuration and mount | `stage-03-configuration-mount.md` | Partially functional |
| 4 Construction work enabled | `stage-04-construction-work.md` | Partially functional |
| 5 Field conditions and wear | `stage-05-field-conditions-wear.md` | Functional |
| 6 Service, repair and lay-up | `stage-06-service-repair-layup.md` | Functional (not probed) |
| 7 Observation and alerts | `stage-07-observation-alerts.md` | Functional |
| 8 Resale and NAV | `stage-08-resale-nav.md` | Functional |
| 9 Failure modes and recovery | `stage-09-failure-modes-recovery.md` | Partially functional |
| 10 Profit, invariants, repeatability | `stage-10-profit-invariants-repeatability.md` | Not verifiable (economics) |

`verification.md` records symbol status and evidence class for each claim.
