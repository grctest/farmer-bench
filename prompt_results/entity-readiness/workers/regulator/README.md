# Regulator counterparty — audit index

**Overall verdict: Partially functional (source-verified).** Technical support: partial — regulator standing is now genuinely consequential, and violations post a bounded hit, but the one-hit-per-day suppression branch is still unreachable and there is no regulator-specific observation slice. Economics: **not verifiable** — no runtime probe was authorized.

**Audit frame:** seed `farmbench-audit-052` (fixed), ruleset `standard`, opening `buildStartingState(catalog)` default opening, day 1 morning, horizon 365 days / 1460 phase ticks. No `bun test`, check chain, live provider or dispatcher probe. Runtime behavior is **not re-probed**.

## Stage documents

- [Stage 1 — Identity and catalog](stage-01-identity-and-catalog.md)
- [Stage 2 — Discovery and interaction](stage-02-discovery-and-interaction.md)
- [Stage 3 — Standing and effect](stage-03-standing-and-effect.md)
- [Stage 4 — Spatial and setback interaction](stage-04-spatial-and-setback-interaction.md)
- [Stage 5 — Reputation consequences](stage-05-reputation-consequences.md)
- [Stage 6 — Observation and alerts](stage-06-observation-and-alerts.md)
- [Stage 7 — Failure modes and recovery](stage-07-failure-modes-and-recovery.md)
- [Stage 8 — Profit, invariants and repeatability](stage-08-profit-invariants-and-repeatability.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification ledger](verification.md)

## Top current findings

| ID | Severity | Finding |
|---|---|---|
| R-01 | Medium | `adjustReputation`'s one-hit-per-day regulator suppression never matches the `violation: <kind>` reason written by `recordViolationReputation` |
| R-02 | Low | Observation exposes a generic counterparty slice but no regulator-specific obligations/filing status slice |

## Now-fixed since the prior (stale) audit

- **Regulator standing is no longer write-only:** `buyer-standing.ts#regulatorComplianceFactor` (`:60-72`) folds the persisted regulator score into every priced buyer's `priceMultiplier`/`termsMultiplier` (`:100,112,115`), live through `getBuyerStanding` used by all sale outlets. [source-verified]
- **Violation hits are bounded and marked:** `reputation.ts#recordViolationReputation` now applies −12 severe / −4 otherwise and writes a `violationMarks` record keyed by violation kind (`:270-293`). [source-verified]
- **Double-counting a filing penalty is avoided:** `compliance.ts:366-373` deliberately reports the schedule row's `reputationDelta` without re-applying it on top of the violation hit. [source-verified]
- **Regulator identity is pre-seeded:** `COUNTERPARTY.regulator` is in `Object.values(COUNTERPARTY)` and pre-seeded by `createReputationState`. [source-verified]

## Evidence labels

`source-verified` = read directly from current `src/`; `committed-artifact` = dated doc evidence; `runtime-probed` = none here; `historical` = stale report lead only. No runtime-success claim is made.
