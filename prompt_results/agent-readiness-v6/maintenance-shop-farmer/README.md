# Maintenance-shop farmer — agentic readiness audit

Audit of `prompts/scenario-prompts/45-maintenance-shop-farmer.md` against the current
tree. Originally re-derived source-first on 2026-12-29; all in-scope findings were
remediated and re-verified with targeted tests on 2026-12-31.

## Overall verdict (post-remediation)

**Fully functional (technical support); economic basis source-consistent.**

| Axis | Result |
|---|---|
| Technical support | **Fully functional** — provider schema, parts lead-time/stock gates, bay-gated jobs, quote basis, pause/resume, observation slice, yard-part replenishment, cancel path and bay pricing are implemented and verified by targeted tests. |
| Economic result | **Source-consistent** — shop repair quotes now equal the NAV-restoring dealer quote, routine service is priced at ≥ its NAV gain, and parts arrival respects its lead time on repeat orders. A fixed-seed 365-day dispatcher run was not executed; see [verification.md](verification.md). |
| Overall | **Fully functional (source-verified + targeted tests)** |

## Configuration this persona plans under

| Field | Value | Basis |
|---|---|---|
| Seed | `1` (the prompt's example; any declared seed works, none was run) | planned |
| Ruleset | `realism_v1` — the only `RulesetId` in the engine; no `standard` ruleset exists | source-verified (`state/advanced-systems-state.ts#RulesetId`) |
| Opening scenario | default `buildStartingState` farm: 10-machine `starting_fleet`, 1 `spare-parts` lot, 4 fields, opening diesel | source-verified (`engine/scenario.ts#buildStartingState`) |
| Horizon | 365 days = 1,460 ticks (4 phases/day: morning/afternoon/evening/night) | source-verified (`engine/simulation` / phase clock) |
| Persona | shop discipline only: order parts, schedule service, open/complete bay-gated jobs, avoid breakdowns. No trading, hiring, marketing. | prompt |

## Evidence classes used

- **source-verified** — read directly from the current tree in this pass.
- **test-verified** — covered by a targeted regression test run on 2026-12-31.
- **historical** — carried from the prompt's own `Current implementation notes` or the prior report; not re-used to establish status.
- **runtime-probed** — none. A fixed-seed dispatcher probe was not executed, so full-season runtime performance is withheld.
- **committed-artifact** — none relied on for current status.

## Current-state findings

| Id | Severity | Status | One-line |
|---|---|---|---|
| MSH-13 | Critical | **Implemented and verified** | `manage_shop` now publishes a closed schema with every real argument and the action enum. |
| MSH-16 | High | **Implemented and verified** | `openRepairJob` quotes on the NAV-restoring dealer basis. |
| MSH-01 | High | **Implemented and verified** | Repeat/concurrent parts orders keep delivered stock and wait a fresh lead time. |
| MSH-37 | High | **Implemented and verified** | Pivot-fire structure damage routes through `applyStructureConditionWrite`; replay is once-keyed. |
| MSH-30 | Medium | **Implemented and verified** | Infrastructure due lines/alerts name `inspect_infrastructure_asset`; machine lines name `schedule_maintenance`. |
| MSH-31 | Medium | **Implemented and verified** | `order`/`open`/`complete` results disclose cost, replacement cover and ready day. |
| MSH-32 | Medium | **Implemented and verified** | Shop jobs persist and resume their paused work orders with operator/trafficability gates. |
| MSH-36 | Medium | **Implemented and verified** | Per-round machine observation publishes hours, service countdown and shop state. |
| MSH-38 | Medium | **Implemented and verified** | Yard repairs accept on-hand shop parts, so the gate is replenishable. |
| MSH-39 | Medium | **Implemented and verified** | Only `realism_v1` exists; a non-realism ruleset now fails validation. |
| MSH-14 | High | **Verified resolved** | Completed shop jobs are pruned by `boundedShopJobs`. |
| MSH-33 | Low | **Implemented and verified** | `orderParts` requires a safe integer quantity (`2.7` is refused). |
| MSH-34 | Low | **Implemented and verified** | Infrastructure overdue uses the year-aware `infrastructureOverdueDays`. |
| MSH-35 | Low | **Implemented and verified** | `manage_shop action=cancel` refunds once and returns the machine; bay upgrades are priced. |
| MSH-40 | Medium | **Verified resolved** | Scheduled service preserves `readyTick` only when a repair is pending. |

## Report index

- [01-orientation.md](01-orientation.md) — Stage 1, orientation and observation.
- [02-parts.md](02-parts.md) — Stage 2, parts ordering and lead times.
- [03-scheduling.md](03-scheduling.md) — Stage 3, `schedule_maintenance` + Night service.
- [04-repair-jobs.md](04-repair-jobs.md) — Stage 4, shop jobs vs `repair_machine`.
- [05-breakdown-avoidance.md](05-breakdown-avoidance.md) — Stage 5, wear/breakdown/grounded/ cold-start.
- [06-value-effects.md](06-value-effects.md) — Stage 6, value bases and repair economics.
- [07-profit.md](07-profit.md) — Stage 7, profit reconciliation and controls.
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, fixes, and the 2026-12-31 implementation status.
- [verification.md](verification.md) — anchors, wiring checks, test runs and gate results.

## Scope

In scope: the narrow preventive-maintenance loop through the public tool surface.
Out of scope: machine trading, custom-work sales, crop-work planning, marketing, home
life and succession. Not audited: live providers or a full 365-day dispatcher run.

---

## Pre-remediation snapshot (2026-12-29 audit)

Preserved verbatim below for audit history. The statuses and verdicts in this
snapshot describe the tree before the 2026-12-31 remediation and are **not**
current.

**Overall verdict (pre-remediation): Partially functional.**

| Axis | Result |
|---|---|
| Technical support | Partially functional — the shop engine, the night routine-service path and `repair_machine` exist and are live, but the shop is not usable through its advertised provider schema and two of its core economics are wrong (`openRepairJob` quote basis, `orderParts` lead-time merge). |
| Economic result | **Not verifiable** (no fixed-seed run was authorized or executed). Source-derived arithmetic shows the shop repair path is strictly dominated (8–16× the NAV it restores) and that repeat parts orders bypass the advertised lead time. |
| Overall | Partially functional |

| Id | Severity | One-line |
|---|---|---|
| MSH-13 | Critical | `manage_shop` provider schema exposes only `action, dueDay, dueYearIndex, evidenceComplete`; `partId`, `quantity`, `machineId`, `jobId`, `hours` are dropped, so the shop cannot be driven from the exported schema. |
| MSH-16 | High | `openRepairJob` quotes on `fullConditionValueCents` instead of the haircut/age basis that prices the NAV restored; the shop path is 8–16× the dealer quote and always NAV-negative. |
| MSH-01 | High | `orderParts` never resets `arrivesDay`: a repeat (or concurrent) order on an existing part line inherits the first arrival stamp and becomes instantly on-hand, bypassing the lead time. |
| MSH-37 | High | Pivot-fire structure damage writes `condition` without `applyStructureConditionWrite`, leaving `resaleValueCents` stale (overstated NAV). |
| MSH-30 | Medium | `manage_shop due` / `shopAlerts` point infrastructure-inspection lines at `manage_shop` / `schedule_maintenance`; the only completion path is `inspect_infrastructure_asset`. |
| MSH-31 | Medium | `manage_shop` `order`/`open` results drop `costCents`, downtime and `replacementCover`; the agent sees only `{id}`. |
| MSH-32 | Medium | Shop jobs do not ride the persisted pause/resume seam: a shop-opened job pauses the bound order but never resumes it on completion. |
| MSH-36 | Medium | The per-round observation `machines` slice omits engine hours, service countdown and shop state; only overdue/ready alerts are surfaced. |
| MSH-38 | Medium | `repair_machine vendor=yard` needs a `spare-parts` inventory lot that no tool can replenish (opening has exactly one). |
| MSH-39 | Medium | Audit prompt requires a `standard` ruleset that no longer exists (only `realism_v1`). |
| MSH-33 | Low | `orderParts` accepts fractional quantities and silently floors them. |
| MSH-34 | Low | `maintenanceDue` infrastructure overdue test compares `dueDay` against the current day without a year ordinal. |
| MSH-35 | Low | No cancel path for an open shop job; `upgrade` bay hours is free up to 64. |
