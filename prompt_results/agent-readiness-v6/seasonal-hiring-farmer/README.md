# Prompt: The seasonal-hiring farmer

Audit report for `prompts/scenario-prompts/87-seasonal-hiring-farmer.md`, re-derived from current source on **2026-12-29**.

## Verdict

**Partially functional** (source-only).

- **Technical support: Partially functional.** The whole hiring → onboarding → morale → payroll → reserve loop is exposed through the public tool surface, registered once, provider-visible, schema-admitted and wired to real engine mutations, Night passes, ledger postings, observation and invariants. Two High defects remain: a bare (no-index) hire still accepts caller-authored reliability/no-show values inside the published band (F-01, previously H-02), and the Night emergency resolver discards the outcome it resolves and can be re-resolved through the tool (F-02). Two Mediums (observation drops the peak ramp extension, F-03; the emergency schedule is not observable before a call, F-04) and two Lows (F-05, F-06) are also open. The post-remediation note's H-01 and H-03 core fixes are confirmed.
- **Economic result: not re-probed.** No fixed-seed public-dispatcher probe or 365-day season was executed in this pass (no explicit operator authorization). The only committed 365-day artifact (`docs/reference/scripted-year-baseline.json`) is a scripted driver, not this persona, and does not establish persona profitability.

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
