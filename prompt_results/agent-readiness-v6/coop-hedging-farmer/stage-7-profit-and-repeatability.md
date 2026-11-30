# Stage 7 — Profit and repeatability

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All named tools resolve to exactly one registry entry with matching actions/aliases. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Phase locks, domain prerequisites, capacity and inventory/cash gates let a correct agent arrive without hidden state. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Dispatcher validation/normalization routes to the real handler; work orders bind resources or queue with an activation path. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | Margin/receivable/co-op NAV buckets are computed by `scoreFarmRun`; F21-03 can misstate a negotiated sale. | src/farmbench/engine/scoring.ts#scoreFarmRun | source-verified | Partial |
| Observable / recoverable | Observations, status reads, deadlines and enabling tools disclose prerequisites; rejections are specific and non-destructive. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Cash/inventory post once; invariants validate state at commit and across the next tick. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; persona economics not verifiable (committed-artifact). | README.md / docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Complete trace

- **Public tool/action + schema** — All settlement and read tools used for reconciliation.
- **Registration and availability predicate** — Patronage/contract/option/negotiation cycles repeatable through public tools.
- **Handler** — `advanceFinancialLifecycles` and Night passes run in `runNightDomainPasses`.
- **Engine mutation / Night caller** — Night financial lifecycle sweeps run each tick.
- **Persisted state and invariants** — Invariants validated at commit; year boundary not runtime-probed.
- **Observation/alert** — `buildObservation` publishes deadlines and standing changes.
- **Ledger/NAV settlement** — Ledger/NAV posted once per cycle.
- **Exact source symbol / evidence class** — engine/financial-lifecycle.ts#advanceFinancialLifecycles, engine/scoring.ts#scoreFarmRun — source-verified

## Stage verdict

Partially functional: technical loops wired, but economics unverified and F21-03 remains.

## Findings touching this stage

- **F21-03 (Low)** can distort a negotiated sale's realized revenue.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_CURE_DAYS`, `src/farmbench/engine/reputation.ts#regulatorStandingView`. Historical stage analysis above is retained; no runtime probe was run.
