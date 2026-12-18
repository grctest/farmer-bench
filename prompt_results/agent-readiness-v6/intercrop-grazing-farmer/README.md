# Agent readiness — the intercrop-grazing farmer (v6 re-audit)

**Overall verdict: Partially functional.**
**Technical support: Partially functional** (source-verified; the loop is implemented but fails the Exposed gate on two stages and carries a Critical NAV-mint defect).
**Economic viability: Not verifiable** (source-only audit; no fixed-seed dispatcher probe was authorized and none was run; no persona-specific profitability artifact exists).

This audit answers one question: can a companion-crop integrator run a **plant → graze → terminate** loop through the public tool surface over a 365-day season, and can it profit? It is a **source-verified** audit of the current codebase at `/workspace/farmer-bench`. No tests, no live model provider, and no fixed-seed dispatcher probe were run.

## Evidence legend

| Label | Meaning in this report |
|---|---|
| **source-verified** | Derived by direct reads of current `src/farmbench/**` and `lat.md/**`. Arithmetic from source constants. |
| **committed-artifact** | A dated committed file (e.g. a test or reference artifact) cited as historical evidence only, not proof of today's runtime. |
| **runtime-probed** | Not used in this audit. No dispatcher probe was run. |
| **historical** | A claim from a prior audit report, retained only as a lead. |

## Persona / run record (source-verified)

| Field | Value | Source |
|---|---|---|
| Seed | Chosen persona seed **`1`**; **not re-probed** | operator constraint (no dispatcher probe) |
| Ruleset id | `realism_v1` | `src/farmbench/engine/run-config.ts#resolveRunConfig` (line 233) |
| Livestock detail | `individual` | `src/farmbench/engine/run-config.ts#resolveRunConfig` (line 235) |
| Spatial mode | realism (1 m grid, zones) | `src/farmbench/engine/run-config.ts#resolveSpatialConfig`; `lat.md/crops.md` |
| Difficulty / observability | `standard` / `full` (defaults) | `resolveRunConfig` lines 207–215 |
| Opening scenario | `buildStartingState(catalog)`: one 40-acre field `F-001` with two opening zones; one herd `H-001` of 60 **layers**; cash 10,000,000¢; operating line 5,000,000¢ | `src/farmbench/engine/scenario.ts` lines 82–83, 223–237, 707–750, 767–799 |
| Active domains | `field_work` (crops), `livestock` (layers), markets, finance; apiary empty | `buildStartingState`; `lat.md/tool-domains.md` |
| Horizon | 365 days / 4 phases / 1,460 ticks | `src/farmbench/core/calendar.ts` (`DAYS_PER_CROP_YEAR`, `PHASES_PER_DAY`, `TICKS_PER_CROP_YEAR`); `lat.md/simulation.md` |
| Phase window for the loop | `M/A/E` for all three mutations; `get_intercrop_status` is `*` | `src/farmbench/tools/registry/intercropping.ts` |

**Operational consequence of the opening:** `H-001` is a layer herd, so `graze_cover_crop` refuses it with `UNSUPPORTED_SPECIES`. The persona must first buy a ruminant (`buy_livestock`: beef cow/calf, sheep, dairy or feedlot) before any graze. The tool is still advertised in M/A/E because the `livestock` domain is present (`available: state.livestock.length > 0`, `prerequisite: 'livestock'`).

## Stage index and gate status

| Stage | Document | Verdict | Failing gates |
|---|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional | Observable (count-only alert readout, F-60-05) |
| 2. Planting | [stage-2-planting.md](stage-2-planting.md) | Partially functional | Exposed (no `field_id` in provider schema, F-60-03) |
| 3. Grazing | [stage-3-grazing.md](stage-3-grazing.md) | Partially functional | Exposed (no `days`, F-60-04); Effective/Settled (F-60-01) |
| 4. Termination | [stage-4-termination.md](stage-4-termination.md) | Partially functional | Effective (second N authority / rye immobilization skipped, F-60-02) |
| 5. Herd accounts | [stage-5-herd-accounts.md](stage-5-herd-accounts.md) | Partially functional | Settled/durable (F-60-01 feed and manure reconciliation) |
| 6. Cash-crop interplay | [stage-6-cash-crop-interplay.md](stage-6-cash-crop-interplay.md) | Partially functional | Effective (F-60-02); competition window verified live |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable (economic) | No runtime probe; source arithmetic shows a mint path |

## Findings at a glance

| ID | Severity | Title |
|---|---|---|
| F-60-01 | **Critical** | Grazing feeds unbacked `feedReserveValueCents` into NAV and double-counts manure; money-mint path |
| F-60-03 | **High** | `plant_intercrop` provider schema omits `field_id`/`fieldId` — the agent cannot name the field |
| F-60-04 | **Medium** | `graze_cover_crop` provider schema omits `days` — duration silently defaults to 1 |
| F-60-02 | **Low** | Companion termination uses a second N-credit authority and skips cereal-rye immobilization |
| F-60-05 | **Low** | `get_intercrop_status` publishes only an alert count (`L-60-1r`, still open) |
| F-60-06 | **Low** | Generated intercrop schemas admit unrelated keys from description-word matching |

Full fixes and regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).
Method, symbol inventory, and non-probe statement: [verification.md](verification.md).

## Resolved since prior audit (source-verified)

| Prior ID | Prior status | Current verification |
|---|---|---|
| **M-60-1** | Was open: `cover_ready` alert not actionable | **Resolved.** `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` emits `field:*:cover_ready` with `requires: 'terminate_intercrop'` and `enablingTool: 'terminate_intercrop'` (lines 2020–2027); `salesAlertEnablingTool` maps that id to `terminate_intercrop` (lines 4618–4620); `intercropAlerts` is published into observation via `src/farmbench/engine/observe-views.ts` line 5053. The remaining count-only readout is now F-60-05 / L-60-1r. |
| **C-60-1** | Was open: `terminate_intercrop` only found a work-order path | **Resolved.** `src/farmbench/tools/registry/intercropping.ts#terminate_intercrop` (lines 95–129) calls `terminateIntercrop` directly whenever a standing companion exists; the work-order branch is only the fallback enabling path. |
| **F-60-01** | Open (Critical) | **Still open**, confirmed and expanded with source arithmetic. |
| **F-60-02** | Open (Low) | **Still open**, confirmed: companion path bypasses `soil.ts#coverCropNitrogenCredit` and `cerealRyeImmobilizationPenaltyLbAc`. |
| **L-60-1r** | Open (Low) | **Still open**: `alerts: intercropAlerts(state).length` (count only) at `src/farmbench/tools/registry/intercropping.ts` line 188. |

All prior reports were treated as historical leads only; current status was re-derived from source before consulting any report.
