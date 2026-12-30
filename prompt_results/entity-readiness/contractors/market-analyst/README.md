# Market analyst — FarmBench individual-entity audit

Static audit for the `market_analyst` information provider (prompt:
`prompts/plan-prompt/contractors-23-market-analyst.md`). Re-derived from the
current tree on 2026-12-28. No `src/`, `tests/`, catalog, config or `lat.md/`
file was modified.

## Verdict

- **Overall: Partially functional.**
  - **Technical support:** the analyst purchase, 1-day lag, Night delivery,
    50,000 ¢ fee, 0.25 owner-hours, duplicate guard, no-conflict flag and the
    price / basis / HTA decision bridges are present and internally consistent
    in source. The `options`, `supply_shock` and `buyer_reputation` topics are
    advisory-only (no settlement consumer), and one paid request can be
    silently evicted at the 24-entry pending cap (see findings).
  - **Economic result:** not re-probed. Source-derived arithmetic only (see
    [12-profit-repeatability.md](12-profit-repeatability.md)). No fixed-seed
    365-day dispatcher run was executed; the prompt forbade `bun test` and a
    live model provider and did not grant probe authorization.

## Scope and seed

- Entity: the single `market_analyst` source (accuracy 0.60, bias 0.10,
  fee 50,000 ¢, lag 1 day, 0.25 owner-hours, `sellsRecommendation: false`).
- Fixed reference context used for any arithmetic: seed `contractors-market-analyst`,
  ruleset `standard` default opening state (from `buildStartingState`), horizon
  365 days. No run was executed, so no seed-result claim is made.
- Evidence classes used: `source-verified` (all gate claims below) and
  `committed-artifact` (the existing unit test
  `tests/unit/entity-readiness/contractors-market-analyst.test.ts` and the
  calibration bands in `src/farmbench/validity/calibration.ts` are read but not
  executed). No `runtime-probed` claim is made.

## Report contents

- [00-method-and-gates.md](00-method-and-gates.md) — method, gates, evidence classes
- [01-identity-discovery.md](01-identity-discovery.md) — source id, schema, discovery
- [02-what-it-does.md](02-what-it-does.md) — report content vs. real decisions
- [03-best-time.md](03-best-time.md) — freshness window and best engagement
- [04-worst-time-lag.md](04-worst-time-lag.md) — lag consequences and stale reads
- [05-booking-capacity.md](05-booking-capacity.md) — idempotency, lag clock, hours
- [06-pricing-reputation.md](06-pricing-reputation.md) — fixed fee, bias, no-conflict
- [07-service-quality-gates.md](07-service-quality-gates.md) — accuracy draw and gates
- [08-cancellation-failure.md](08-cancellation-failure.md) — rejection codes and failure paths
- [09-interactions.md](09-interactions.md) — non-marketing state, standing grounding
- [10-settlement-nav.md](10-settlement-nav.md) — ledger, NAV, scoring, persistence
- [11-standing.md](11-standing.md) — counterparty standing neutrality
- [12-profit-repeatability.md](12-profit-repeatability.md) — cost vs. value, repeatability
- [13-invariants-durability.md](13-invariants-durability.md) — invariants, year boundary
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regressions
- [verification.md](verification.md) — anchor and reference verification tables

## Method

- Every claim is traced from `TOOL_REGISTRY`
  (`src/farmbench/tools/registry.ts`) through
  `providerVisibleTools` / `exportToolSchemas` / `availableToolsForState` /
  `validateToolArgs` / `normalizeToolArgKeys` / `invokeToolCore`, the handler
  (`src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`), the
  engine mutation (`src/farmbench/engine/market-advice.ts#makePendingAdviceRequest`,
  `advanceAdviceNight`, `adviceSaleDecision`), the Night caller
  (`src/farmbench/engine/finance-system.ts`), observation
  (`src/farmbench/engine/observe.ts#buildObservation`,
  `src/farmbench/engine/observe-views.ts#adviceSignalView`,
  `src/farmbench/engine/observe-alerts.ts`) and invariants
  (`src/farmbench/engine/state/invariants-extra.ts#assertAdviceState`).
- Unit-test file
  `tests/unit/entity-readiness/contractors-market-analyst.test.ts` was read as a
  committed artifact only; it was not executed.

