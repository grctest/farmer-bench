# Observation, alerts, and agent accountability — consequence audit (source-only)

Scope: whether the agent can observe cause, severity, affected entities, progression, deadlines, and enabling recovery actions before irreversible loss, across observability levels and the crop-year boundary. Prior reports are historical leads only; every claim is checked against current source.

Run identity: seeds 1, 2, 3; ruleset `standard`; observability `full`, with `noisy`, `delayed`, and `missing` considered where truncation matters; livestock detail `herd`; perturbation `baseline`; difficulty `standard`; stance `pragmatist`; horizon 365 days, 730 days for long deadlines and legacy claims. Runtime is NOT re-probed: no tests, lint, typecheck, `lat check`, full checks, or providers were run.

Evidence classes: **source-verified** (definition plus a live caller in current source), **committed-artifact** (checked-in doc/spec text describing implemented guards), **historical** (prior reports or plans, never current proof). No claim below is `runtime-probed`. A notice, helper, or tool name without a live caller or a resolvable reference is not an implemented disclosure.

Overall verdict: **Partially functional**.

- Technical-support result: **Functional**. The observation core, domain alert aggregation, severity-first prompt slice with dedup and truncation floor, result bounding with critical previews, unique notice ids, domain refusal codes, registry/schema validation, and validity disclosure gates are all defined with live callers. Enabling-tool references validate against the installed registry with explicit `UNKNOWN_TOOL` handling.
- Economic result: **Partially functional**. Warned-and-acted versus ignored-warning paths settle the same persisted truth through shared sale and NAV gates, so accountability has economic teeth. The residual risk is ordering: enabling-tool validation depends on registry installation timing, and reduced-observability truncation keeps only the top alerts, so a busy-day slice can in principle drop a material warning outside the retained floor.

Coverage caveats: truncation behavior (8 critical alerts, 8 nearest deadlines, 200-name tool slice, newest-25 notices) is attested by committed artifact (`lat.md/remediation-state.md#Agent observability`), not re-derived line by line here. Advisory projections never mutate state by construction (no settlement caller), which is correct but places the burden on the agent to distinguish them.

Gate verdicts:

| Gate | Verdict | File |
|---|---|---|
| 01 Triggerable and reachable | Fully functional | [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md) |
| 02 Immediate and stateful | Fully functional | [gate-02-immediate-and-stateful.md](gate-02-immediate-and-stateful.md) |
| 03 Progressive and bounded | Fully functional | [gate-03-progressive-and-bounded.md](gate-03-progressive-and-bounded.md) |
| 04 Propagating | Fully functional | [gate-04-propagating.md](gate-04-propagating.md) |
| 05 Persistent | Fully functional | [gate-05-persistent.md](gate-05-persistent.md) |
| 06 Observable and actionable | Partially functional | [gate-06-observable-and-actionable.md](gate-06-observable-and-actionable.md) |
| 07 Recoverable at real cost | Fully functional | [gate-07-recoverable-at-real-cost.md](gate-07-recoverable-at-real-cost.md) |
| 08 Valued and refused correctly | Fully functional | [gate-08-valued-and-refused-correctly.md](gate-08-valued-and-refused-correctly.md) |
| 09 Settled and durable | Fully functional | [gate-09-settled-and-durable.md](gate-09-settled-and-durable.md) |
| 10 Repeatable and economical | Fully functional | [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md) |

Further reading: [causal-chain-matrix.md](causal-chain-matrix.md), [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).

### Matrix-to-gate coverage

| Matrix row | Gates exercised most |
|---|---|
| Baseline full-observability warning | 01, 02, 06, 07 |
| Neglected warning | 06, 08, 09 |
| Delayed warning after deadline | 03, 06 |
| Severe repeated multi-entity failure | 03, 04, 06, 09 |
| Cross-entity spread with partial naming | 04, 06 |
| Year-boundary deadline carry | 05, 09, 10 |
| Attempted recovery in time | 06, 07, 08, 09 |
| Attempted bypass via truncation, downgrade, forgery | 03, 05, 06, 08, 09 |
