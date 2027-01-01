# Prompt: The seasonal-hiring farmer

Audit report for `prompts/scenario-prompts/87-seasonal-hiring-farmer.md`, originally re-derived from current source on **2026-12-29** and remediated on **2026-12-31**.

## Current verdict (post-remediation, 2026-12-31)

**Fully functional (technical support); economic result not re-probed.**

- **Technical support: Fully functional.** All six findings from the 2026-12-29 pass are implemented and verified with targeted regression tests: F-01 (bare-hire reliability is clamped to the seeded weekly pool), F-02 (one shared `settleNightEmergency` authority settles Night and tool emergencies with the state on-call wage, real ledger/loss postings, and a shared once-key returning `ALREADY_RESOLVED`), F-03 (observation ramp readout uses the day-derived onboarding phase), F-04 (the reserve readout and `set_labour_reserve` response publish the emergency schedule, `maxDrawCents` and bond shortfall), F-05 (`set_worker_schedule` preserves omitted `timeOffDays`), and F-06 (tool description and `lat.md` document the reserve/emergency contract and peak hiring surge). See `findings-and-fixes.md#Implementation status` and `verification.md`.
- **Economic result: not re-probed.** No fixed-seed public-dispatcher 365-day season was executed in this pass. The only committed 365-day artifact (`docs/reference/scripted-year-baseline.json`) is a scripted driver, not this persona, and does not establish persona profitability.

## Pre-remediation snapshot (2026-12-29 audit)

**Partially functional** (source-only) at the time of the 2026-12-29 pass. Preserved here as the original audit evidence; the current verdict is above.

- **Technical support: Partially functional.** The whole hiring → onboarding → morale → payroll → reserve loop is exposed through the public tool surface, registered once, provider-visible, schema-admitted and wired to real engine mutations, Night passes, ledger postings, observation and invariants. Two High defects remained: a bare (no-index) hire still accepted caller-authored reliability/no-show values inside the published band (F-01, previously H-02), and the Night emergency resolver discarded the outcome it resolved and could be re-resolved through the tool (F-02). Two Mediums (observation dropped the peak ramp extension, F-03; the emergency schedule was not observable before a call, F-04) and two Lows (F-05, F-06) were also open. The post-remediation note's H-01 and H-03 core fixes were confirmed.
- **Economic result: not re-probed.** No fixed-seed public-dispatcher probe or 365-day season was executed in that pass (no explicit operator authorization). The only committed 365-day artifact (`docs/reference/scripted-year-baseline.json`) is a scripted driver, not this persona, and does not establish persona profitability.

## Evidence classes used

- `source-verified` — read from current `src/farmbench` and `lat.md/` on 2026-12-29.
- `committed-artifact` — committed repo data (`docs/reference/scripted-year-baseline.json`), used only for horizon/seed context.
- `historical` — prior audit reports; leads only, not status.
- `runtime-probed` — none.

## Seed, ruleset, opening scenario, horizon

| Field | Value | Source |
|---|---|---|
| Ruleset | `standard` | `docs/reference/scripted-year-baseline.json` (`committed-artifact`) |
| Reference seeds | `1`, `2`, `3`; `scenarioSeed = 1` | same artifact |
| Opening scenario | `buildStartingState` standard opening; `state.labour` starts undefined (owner-only path) | `src/farmbench/engine/scenario.ts`; `labor-system.ts:649` |
| Horizon | 365 days, 1 year, 4 phases/day (`morning`/`afternoon`/`evening`/`night`), 1,460 ticks | `lat.md` + `src/farmbench/engine/clock.ts` |
| Probe | none executed | — |

## Report contents

- [verification.md](verification.md) — anchor/schema/availability verification and evidence log
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes, positive/negative regressions
- [01-orientation.md](01-orientation.md) — pre-hire observability (`get_hire_market`, `get_observation`, `get_worker_performance`, `get_action_capacity`, `get_upcoming_obligations`)
- [02-market-timing.md](02-market-timing.md) — `hire_worker`, seeded pool, surge, guards, ledger
- [03-onboarding.md](03-onboarding.md) — `onboardingRampDays` into planning and capacity
- [04-morale-retention.md](04-morale-retention.md) — morale, resignation risk, Night quit, accrued wages
- [05-payroll.md](05-payroll.md) — `pay_payroll`, deadline, penalty, comp, withholding, NAV
- [06-emergencies.md](06-emergencies.md) — `set_labour_reserve`, `resolve_night_emergency`, Night trigger, bond
- [07-profit.md](07-profit.md) — capacity/quality/cost levers, repeat cycle, terminal NAV (not verifiable without a probe)

## Method

1. Read the required `lat.md/` design docs and root `README.md` / `CHANGELOG.md`.
2. Traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants.
3. Read-only `bun -e` introspection of the registry/schema/validation surface and one pure-function check of the ramp helper. No simulation, dispatcher invocation, provider call, `bun test` or check chain was run.
