# Findings and fixes — resilient-power and automation farmer (v4)

All findings re-derived from current source; v1/v2 had no folder, v3 was the baseline. **v3 fixed-seed probes were not re-run in v4 (source-verified, runtime not re-probed).** Status: `FIXED`, `still-open`, with residual noted. Post-v3 fixes align with CHANGELOG "winterisation settlement" and the v3 findings remediation pass.

## Ranked summary

| ID | Severity | Status | Finding |
|---|---|---|---|
| RP-01 | Critical | FIXED | Stale proposal TTL restores standing timers. |
| RP-02 | High | FIXED | Power gates irrigation automation. |
| RP-03 | High | FIXED | `refuel_generator` tool added. |
| RP-04 | High | FIXED | Seeded outages added. |
| RP-16 | High | PARTIAL | 2/3 profitable; flags verified bidirectionally; seed 1 unprofitable, no uptime reward. |
| RP-05 | Medium | FIXED | Power/fuel observability added. |
| RP-09 | Medium | FIXED | Generator condition gating. |
| RP-10 | Medium | FIXED (residual) | kW burn; no ledger cost. |
| RP-06/08/17 | Medium | still-open (partial) | Schema-residual, pause, service-alert gaps. |
| RP-11/12 | Low | still-open | Naming and early-restore gaps. |
| RP-13/14/15 | Info | FIXED | Prior fixes intact. |

---

## RP-01 (Critical) — FIXED: standing timer no longer wedges

`src/farmbench/engine/automation.ts:160-177` computes `ttlTicks = AUTO_CANCEL_PAUSED_DAYS * PHASES_PER_DAY`, finds stale `proposed` `irrigate_run` orders older than the TTL and cancels them with reason `automation_stale`, before the `already_scheduled` check at `:220-228`. A standing timer can now propose again. This is the v3 proposed fix; no further action needed.

## RP-02 (High) — FIXED: outage gates irrigation

`src/farmbench/engine/automation.ts:185-211` checks `powerAvailable(next)` in the irrigation branch, emits reason `power_unavailable` and a `IRRIGATION_POWER_UNAVAILABLE` notice naming `buy_automation`/`refuel_generator`, and skips order creation. FIXED.

## RP-03 (High) — FIXED: generator refuelling exposed

`src/farmbench/tools/registry/infrastructure.ts:443-445` registers `refuel_generator`; `:513,521` increment `power.generatorFuelL` and post the fuel cost. `generatorUsable` also checks fuel (`src/farmbench/engine/power-system.ts:49-58`).

## RP-04 (High) — FIXED: exogenous outages exist

`src/farmbench/engine/events.ts:61` defines `GRID_OUTAGE_DAYS`, `:507` calls `reportStormGridOutage`, and `:581` calls `reportGridOutage`; notices name the enabling tools (`:526,597`). The "self-reported only" finding is resolved.

## RP-05 (Medium) — FIXED: power observability published

`src/farmbench/engine/observe-views.ts:1095-1096` exposes `outageDaysRemaining`/`generatorFuelL`, `src/farmbench/engine/observe.ts:1206` includes the view, and `src/farmbench/engine/observe-alerts.ts:512,766` emits outage/fuel alerts with enabling tools. FIXED.

## RP-09 (Medium) — FIXED: worn generator gated

`generatorUsable` (`src/farmbench/engine/power-system.ts:49-65`) requires a `generator_auto_transfer` asset with `conditionPct > 0`; `powerAvailable` (`:91-99`) depends on it.

## RP-10 (Medium) — FIXED (residual): burn is kW-based

`generatorBurnForNight` (`src/farmbench/engine/power-system.ts:137-141`) derives burn from `generatorKw` via `GENERATOR_BURN_L_PER_KW_NIGHT`, used at `:160`. Residual: no priced ledger entry per night. **Fix (residual):** post the fuel cost nightly to utilities/cash using `fuelDeliveryCostCents`.

## RP-06 (Medium) — still-open (partial): schema parity

Observed field conditions are now engine-derived and caller-supplied values are rejected (`src/farmbench/tools/registry/scheduler.ts:1094,1207`), so the missing observed-condition schema keys are moot; `set_resume_conditions` still reads `input['conditions']` (`:1030`) and publishes `resumeConditions` (`:1045`). Residual: the generated provider schema for the remaining `conditions` key was not re-verified. **Fix:** add explicit `TOOL_ARG_KEYS_BY_NAME` entry for `conditions` plus a schema-parity test.

## RP-07 (Medium) — FIXED: night resume plan applies decisions

`applyNightResumePlan` (`src/farmbench/engine/scheduler/index.ts:1200-1248`) now books sunk cost on cancel and rebinds a free qualified machine/operator on resume; the night pass calls it with engine-derived conditions and `windowOpen: resumeWindowOpen(...)` (`:1418-1466`) instead of a hardcoded `true`. The "telemetry-only" defect is closed; not re-probed.

## RP-08 (Medium) — still-open: pause kind

`pause_work_order` still passes literal `'operator'` regardless of `reason`. **Fix:** map `reason` to a `pausedKind` and pass it through.

## RP-17 (Medium) — still-open (partial): asset wear

Asset wear is now charged only for nights the asset actually worked (`src/farmbench/engine/automation.ts:94`; `bookAssetNight` at `src/farmbench/engine/automation-assets.ts:277-293`), and `automationLoadKw` (`:313`) plus backup-capacity checks (`:327`) gate load — so idle assets no longer silently decay. Residual: `noticeEnablingTool` (`src/farmbench/engine/observe-alerts.ts:1034-1048`) still has no due-service/asset-condition alert. **Fix:** publish due-service deadlines in `buildObservation` and tie NAV to serviced condition.

## RP-11 / RP-12 (Low) — still-open

`get_grid_status` still reports spatial grid geometry (`src/farmbench/tools/registry/grid.ts:81`); the duplicate registration was removed from `registry/observability.ts`, but the name still collides semantically with power-grid expectations. No `restore_grid` tool ends an outage early. **Fix:** alias the tool name or cross-reference `get_power_status`; add a `restore_grid` action with an audit notice.

## RP-16 (High) — PARTIAL: published flags verified; seed 1 unprofitable

`docs/reference/scripted-year-baseline.json:14-44` records seed 1 −478,835¢ (`profitable:false`) and seeds 2–3 +945,707/+1,469,650¢ (`profitable:true`) — 2/3 profitable. `scripts/check-reference-year.ts:13,40-55` keeps `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only as the published-flag threshold and fails closed when a published flag disagrees with recomputed profit; `lat.md/validity-evidence.md` records the same split with bidirectional checks. **Caveat:** seed 1 remains unprofitable and there is no uptime band or NAV credit for avoided outage losses; the historical -$40k uptime cost is not re-probed. **Fix:** assert a powered run beats an unpowered one under the same seeded outage schedule and (with external calibration) publish an uptime band.

## RP-13 / RP-14 / RP-15 (Info) — FIXED

NAV buckets for automation/sensor capital (`src/farmbench/engine/scoring.ts`), carry-over resume tool/plan wiring (`src/farmbench/tools/registry/scheduler.ts`, `src/farmbench/engine/scheduler/index.ts`), and failed well/pump/barn/storage gates (`infrastructure-assets.ts`) remain verified by symbol presence; not re-probed.

## v3 findings closed by applied fixes

RP-01, RP-02, RP-03, RP-04, RP-05, RP-07 (night resume plan applies decisions, `src/farmbench/engine/scheduler/index.ts:1200-1248,1418-1466`), RP-09, and the already-FIXED RP-13/14/15. Partial: RP-06 (resume observed conditions now engine-derived, `src/farmbench/tools/registry/scheduler.ts:1094,1207`), RP-10 (residual), RP-16 (published flags verified bidirectionally, not universal profitability), RP-17 (wear only when working, `src/farmbench/engine/automation.ts:94`). Retained still-open/PARTIAL: RP-06 (schema parity residual), RP-08, RP-11, RP-12, RP-17 (no due-service alert), and the RP-10/RP-16 residuals.
