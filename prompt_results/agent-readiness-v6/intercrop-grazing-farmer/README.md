# Intercrop-grazing farmer — agent readiness v6 (current-source snapshot)

**Overall verdict: Partially functional.** Technical support is partial (one Critical core-loop blocker, 1 Medium, 3 Low); economic viability is not verifiable from source.

This audit read the assigned prompt in full, the non-test `lat.md/` design/implementation-map docs plus root `README.md` and `CHANGELOG.md`, then re-derived every material claim from current source. No `bun test`, full check chain, script, CLI, fixed-seed dispatcher probe, or live model provider was run. All wiring claims are **source-verified**; the reference lens baseline is **committed-artifact**; earlier audit packs are **historical** leads only. No claim is **runtime-probed**.

## Recorded persona context (intent, not executed)

- Seed: 1 (illustrative fixed seed named by the prompt; no run performed).
- Ruleset: `standard` (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`).
- Opening scenario/state: canonical `standard`, active domains `field_work`/`livestock`; not instantiated.
- Horizon: 365 days / 4 phases per day (`src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `#PHASES_PER_DAY`).

## Technical support (source-verified)

`plant_intercrop`, `graze_cover_crop`, `terminate_intercrop` and `get_intercrop_status` are single, provider-visible `field_work` registrations reaching real engine mutations: one active companion per field, engine-priced seed, closed companion ids (`clover`/`vetch`/`cereal_rye`), 21-day rest plus residual floor, feed-reserve/manure credit, minimum termination age and one-time N credit. `intercropFactor` reaches `createAgronomySystem` for the first 60 days. **Critical blocker (C-60-1):** the current `terminate_intercrop` handler requires a bound, active/reserved `terminate_cover` work order, but `createTerminateWorkOrder` returns `NO_CROP` for a companion-only field and `NOT_A_COVER` for a cash-crop field (only `cover_mix`/`alfalfa` stands qualify), so the advertised direct companion termination path, N credit and residue payoff are unreachable. Regrowth during rest ignores live rain/soil N; `manureHandlingEconomics` has no production caller; companion rye termination bypasses the immobilization advice.

**Now fixed since the prior deliverable:** M-60-1's observation-level enabling-tool gap is substantially closed — `observe-alerts.ts#fieldDecisionProjection` now emits a `field:*:cover_ready` alert with `requires: 'terminate_intercrop'` for eligible companions and `salesAlertEnablingTool` resolves it; `intercropAlerts` is now published by `observe-views.ts`. Residual (Low): `get_intercrop_status` still publishes only `alerts: <count>` and `intercropAlerts` itself still carries no enabling tool.

## Economic viability (not verifiable from source)

No fixed-seed 365-day persona run was executed. Companion seed, grazing labour, feed value, manure return, competition, termination timing, yield and NAV were traced but never measured; the published lens baseline is a committed artifact, not this persona's margin.

## Stage documents

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 | Planting | [stage-2-planting.md](stage-2-planting.md) | Fully functional |
| 3 | Grazing | [stage-3-grazing.md](stage-3-grazing.md) | Partially functional |
| 4 | Termination | [stage-4-termination.md](stage-4-termination.md) | Not functional (direct path blocked) |
| 5 | Herd accounts | [stage-5-herd-accounts.md](stage-5-herd-accounts.md) | Partially functional |
| 6 | Cash-crop interplay | [stage-6-cash-crop-interplay.md](stage-6-cash-crop-interplay.md) | Partially functional |
| 7 | Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

## Severity counts

Critical 1; High 0; Medium 1; Low 3. Total open findings: 5.

## Top open issues

- **C-60-1 (Critical):** `terminate_intercrop` requires a bound `terminate_cover` work order that cannot be created for a companion field; termination/N credit unreachable.
- **M-60-2 (Medium):** `coverPaddockFor` regrows companion forage with `rainMm: 0, nitrogenKgHa: 0`.
- **L-60-1r (Low, residual of now-fixed M-60-1):** `get_intercrop_status` publishes only an alert count and `intercropAlerts` has no enabling tool (observation layer now does).
- **L-60-3 (Low):** `manureHandlingEconomics` has no production caller.
- **L-60-4 (Low):** companion cereal-rye termination bypasses `cerealRyeImmobilizationPenaltyLbAc`.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
