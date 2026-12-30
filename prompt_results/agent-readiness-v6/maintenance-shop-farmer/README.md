# Maintenance-shop farmer — agentic readiness audit

Audit of `prompts/scenario-prompts/45-maintenance-shop-farmer.md` against the current
tree. Re-derived source-first on 2026-12-29. No runtime probe was executed and no
source, test, catalog, config or `lat.md/` file was modified.

## Overall verdict

**Partially functional.**

| Axis | Result |
|---|---|
| Technical support | Partially functional — the shop engine, the night routine-service path and `repair_machine` exist and are live, but the shop is not usable through its advertised provider schema and two of its core economics are wrong (`openRepairJob` quote basis, `orderParts` lead-time merge). |
| Economic result | **Not verifiable** (no fixed-seed run was authorized or executed). Source-derived arithmetic shows the shop repair path is strictly dominated (8–16× the NAV it restores) and that repeat parts orders bypass the advertised lead time. |
| Overall | Partially functional |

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
- **historical** — carried from the prompt's own `Current implementation notes` or the prior report; not re-used to establish status.
- **runtime-probed** — none. A fixed-seed dispatcher probe was **not** authorized, so every runtime-success claim is withheld.
- **committed-artifact** — none relied on for current status.

## Report index

- [01-orientation.md](01-orientation.md) — Stage 1, orientation and observation.
- [02-parts.md](02-parts.md) — Stage 2, parts ordering and lead times.
- [03-scheduling.md](03-scheduling.md) — Stage 3, `schedule_maintenance` + Night service.
- [04-repair-jobs.md](04-repair-jobs.md) — Stage 4, shop jobs vs `repair_machine`.
- [05-breakdown-avoidance.md](05-breakdown-avoidance.md) — Stage 5, wear/breakdown/grounded/ cold-start.
- [06-value-effects.md](06-value-effects.md) — Stage 6, value bases and repair economics.
- [07-profit.md](07-profit.md) — Stage 7, profit reconciliation and controls.
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and regression scenarios.
- [verification.md](verification.md) — anchors, wiring checks, gate results.

## Headline findings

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

## Scope

In scope: the narrow preventive-maintenance loop through the public tool surface.
Out of scope: machine trading, custom-work sales, crop-work planning, marketing, home
life and succession. Not audited: `bun test`, the full check chain, live providers.
