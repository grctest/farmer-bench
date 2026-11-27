# Skid loader bucket — individual-entity readiness audit (index)

## Audit frame (declared, not executed)

- **Entity:** `skid_loader_bucket` (Skid loader bucket), 1.8 m working width, 150,000¢ new / 75,000¢ used / 4,000¢ per month lease. Distinct catalog machine, not a caller label on `skid_loader`.
- **Persona:** an agent playing one 365-day season whose goal includes acquiring, mounting, using, maintaining and reselling this attachment.
- **Seed:** `1` (declared audit frame only — **no dispatcher run was executed**).
- **Ruleset:** `standard` (leaderboard default per `README.md`).
- **Opening scenario:** shipped standard opening state; `catalog/data/equipment.json#starting_fleet` contains no skid loader or attachment, so the entity must be bought or leased through `buy_machine`/`lease_machine`. Year 0, day 1.
- **Horizon:** 365 crop-year days / 1,460 ticks.
- **Authorization:** no operator authorization for a fixed-seed public-dispatcher probe and no live model provider; `bun test`, the full check chain and probes were **not** run. All material claims below are **source-verified** against current `src/` or **committed-artifact** (root README/CHANGELOG dated statements). No claim is **runtime-probed**.

## Overall verdict

**Partially functional.**

- **Technical support: partially functional (source-verified).** Catalog identity, new/used/lease acquisition, mount configuration, construct work-order completion, wear/service/repair, observation and resale/NAV all have live handlers and engine callers. One core-loop gate is advertised but unreachable through the public schema: the attachment-specific construct constraint (`requiredAttachmentId` / `attachmentKind`) cannot be sent in a native `start_work_order` call.
- **Economics: not verifiable.** A source-only audit can prove the mechanics exist; it cannot prove a fixed-seed 365-day season is profitable for this entity. No entity-specific lifecycle driver or published per-attachment profit figure exists.

## Top findings (see `findings-and-fixes.md`)

| ID | Severity | Summary |
|---|---|---|
| SLB-01 | High | `start_work_order` generated schema omits `requiredAttachmentId`/`attachmentKind`, so the construct attachment gate in `machineCapabilityVerdict` is unreachable at dispatch. |
| SLB-02 | Medium | `configure_machine` refuses a loader attachment without an explicit operation or a live bound order, reversing the natural configure-then-bind workflow. |
| SLB-03 | Medium | Per-entity economics and a 365-day repeatability path are not published or probed. |
| SLB-04 | Low | Each attachment receives its own 70 L tank stamped by `loaderFuelStamp`; the prompt's "loader's tank" premise is stale. |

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

`verification.md` records the exact symbol/status checks and the evidence class of every claim.
