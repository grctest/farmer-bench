# Market analyst — FarmBench individual-entity audit

Static audit for the `market_analyst` information provider (prompt:
`prompts/plan-prompt/contractors-23-market-analyst.md`). Re-derived from the
current tree on 2026-12-28. The original audit made no source changes;
remediation applied afterward is recorded in the Implementation status section
of [findings-and-fixes.md](findings-and-fixes.md).

## Verdict

- **Overall: Fully functional** (all originally flagged findings F1–F8 are
  implemented and verified by targeted unit tests on the current tree; the
  fixed-seed 365-day dispatcher run was not re-executed in this pass).
  - **Technical support:** the analyst purchase, 1-day lag, Night delivery,
    50,000 ¢ fee, 0.25 owner-hours, duplicate guard, capacity guard,
    no-conflict flag, `decisionUsableAt` publication, retained-read lookup and
    the price / basis / HTA / supply-shock decision bridges are present and
    verified. Basis settlement no longer shrinks by accuracy; `options` is no
    longer advertised; advisory-only topics (`yield`, `buyer_reputation`) are
    documented informational reads that charge owner time only; the
    `market_news` subscription now costs 60,000 ¢ (not cheaper than one read).
  - **Economic result:** source-derived arithmetic only. The subscription no
    longer dominates a single 50,000 ¢ read. A fixed-seed 365-day dispatcher
    run was not executed in this pass, so no seed-result profitability claim is
    made.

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

