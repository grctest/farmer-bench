# Stage 1 — Orientation

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `get_coop_equity`, `get_reputation`, `get_shared_market`, `manage_markets`, `get_options`, `get_negotiation_status`, `get_profit_levers` resolve once across finance/markets/advanced groups. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Reads are phase `*`; `manage_markets calendar|bid` is gated by active market domain. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | `invokeTool` validates/normalizes before handler; reads derive from persisted co-op/reputation/market state. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | `coopEquityValueCents` and `reputationPriceMultiplier` derive from state, not caller labels. | src/farmbench/engine/coop.ts#coopEquityValueCents; src/farmbench/engine/reputation.ts#reputationPriceMultiplier | source-verified | Pass |
| Observable / recoverable | `buildObservation` publishes deadlines (co-op capital calls, option expiry, contract delivery) with enabling tools. | src/farmbench/engine/observe-alerts.ts#namedDeadlines | source-verified | Pass |
| Settled / durable | Read-only stage. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Repeatable read surface; economics not verifiable. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Fully functional.

## Findings touching this stage

None in current source.
