# Intercrop-grazing farmer — agent readiness v6 (current-source snapshot)

**Overall verdict: Partially functional.** Technical support is partial; economic viability is not verifiable from source.

This audit read the assigned prompt in full, the non-test `lat.md/` design/implementation-map docs plus `README.md`/`CHANGELOG.md`, and re-derived every material claim from current source. No `bun test`, full check chain, script, CLI, fixed-seed dispatcher probe, or live model provider was run. All wiring claims are **source-verified**; committed artifacts are **committed-artifact**; earlier audit packs are **historical** leads only. No claim is **runtime-probed**.

## Recorded persona context (intent, not executed)

- Seed: 1 (illustrative fixed seed named by the prompt; no run performed).
- Ruleset: `standard` (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`).
- Opening scenario/state: canonical `standard`, active domains field_work/livestock for this persona; not instantiated.
- Horizon: 365 days / 4 phases per day (`core/calendar.ts#DAYS_PER_CROP_YEAR`, `#PHASES_PER_DAY`).

## Technical support (source-verified)

`plant_intercrop`, `graze_cover_crop`, `terminate_intercrop` and `get_intercrop_status` are single, provider-visible `field_work` registrations reaching real engine mutations: one active companion per field, engine-priced seed, closed companion ids, 21-day rest plus residual floor, feed-reserve/manure credit, minimum termination age and one-time N credit. `intercropFactor` reaches `createAgronomySystem` for the first 60 days. **Critical blocker:** the current `terminate_intercrop` handler requires a bound, active `terminate_cover` work order, but `terminate_crop` refuses a companion-only field (`NO_CROP`) and a cash-crop field (`NOT_A_COVER`), so the advertised direct companion termination path cannot complete. Alerts omit enabling tools and rest regrowth ignores live rain and soil N.

## Economic viability (not verifiable from source)

No fixed-seed 365-day persona run was executed. Companion seed, grazing labour, feed value, manure return, competition, termination timing, yield and NAV were traced but never measured; the published lens baseline is a committed artifact, not this persona's margin.

## Stage documents

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 | Planting | [stage-2-planting.md](stage-2-planting.md) | Partially functional |
| 3 | Grazing | [stage-3-grazing.md](stage-3-grazing.md) | Partially functional |
| 4 | Termination | [stage-4-termination.md](stage-4-termination.md) | Not functional (direct path blocked) |
| 5 | Herd accounts | [stage-5-herd-accounts.md](stage-5-herd-accounts.md) | Partially functional |
| 6 | Cash-crop interplay | [stage-6-cash-crop-interplay.md](stage-6-cash-crop-interplay.md) | Partially functional |
| 7 | Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

## Severity counts

Critical 1; High 0; Medium 2; Low 2.

## Top open issues

- **C-60-1 (Critical):** `terminate_intercrop` requires a bound `terminate_cover` work order; `terminate_crop` cannot create one on companion-only or cash-crop fields, so termination/N credit is unreachable.
- **M-60-1 (Medium):** `intercropAlerts` emits no enabling tool; `get_intercrop_status` publishes only an alert count.
- **M-60-2 (Medium):** `coverPaddockFor` regrows companion forage with `rainMm: 0, nitrogenKgHa: 0`.
- **L-60-3 (Low):** `manureHandlingEconomics` has no production caller.
- **L-60-4 (Low):** companion cereal-rye termination bypasses `cerealRyeImmobilizationPenaltyLbAc`.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
