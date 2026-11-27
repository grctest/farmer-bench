# Skid loader blade — individual-entity readiness audit (index)

## Audit frame (declared, not executed)

- **Entity:** `skid_loader_blade` (Skid loader blade), 2.1 m working width, 180,000¢ new / 90,000¢ used / 4,800¢ per month lease. Catalog-distinct T1 machine, not a caller label on `skid_loader`.
- **Persona:** an agent playing one 365-day season whose goal includes acquiring, mounting, using, maintaining and reselling this attachment.
- **Seed:** `1` (declared only); **ruleset:** `standard`; **opening scenario:** shipped standard opening state (no skid loader or attachment in `starting_fleet`), year 0 day 1; **horizon:** 365 days / 1,460 ticks.
- **Authorization:** no operator authorization for a fixed-seed public-dispatcher probe; `bun test`, the full check chain and live providers were not run. Claims are **source-verified** or **committed-artifact** (README/CHANGELOG). Nothing is labeled runtime-probed.

## Overall verdict

**Partially functional.**

- **Technical support: partially functional (source-verified).** Catalog identity, acquisition, mount, construct completion, wear/service, observation and resale/NAV have live handlers and engine callers. The attachment-specific construct gate cannot be expressed through the public `start_work_order` schema.
- **Economics: not verifiable.** No fixed-seed 365-day per-attachment profit evidence exists; a source audit cannot establish viability.

## Top findings

| ID | Severity | Summary |
|---|---|---|
| BLF-01 | High | `start_work_order` schema omits `requiredAttachmentId`/`attachmentKind`, so `machineCapabilityVerdict`'s attachment gate is unreachable at dispatch. |
| BLF-02 | Medium | `configure_machine` refuses a loader attachment without an explicit operation or live bound order. |
| BLF-03 | Medium | No entity-specific economics/repeatability evidence. |
| BLF-04 | Low | 70 L tank is stamped on each attachment; the prompt's shared-loader-tank premise is stale. |
| BLF-05 | Low | "Grading/snow" has no distinct operation; catalog exposes only generic `construct`. |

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

`verification.md` lists symbol status and evidence class for every claim.
