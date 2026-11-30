# Stage 3 — Forward contracts

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All named tools resolve to exactly one registry entry with matching actions/aliases. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Phase locks, domain prerequisites, capacity and inventory/cash gates let a correct agent arrive without hidden state. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Dispatcher validation/normalization routes to the real handler; work orders bind resources or queue with an activation path. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | `FORWARD_PREMIUM_BPS`, shortfall penalty, buyer-default haircut and published roll/cancel fee bands are engine authorities; fees now bounded (F21-01/02 fixed). | src/farmbench/engine/marketing-contracts.ts#signForwardContract / #contractRollOutcome / #contractCancelOutcome | source-verified | Pass |
| Observable / recoverable | Observations, status reads, deadlines and enabling tools disclose prerequisites; rejections are specific and non-destructive. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Cash/inventory post once; invariants validate state at commit and across the next tick. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; persona economics not verifiable (committed-artifact). | README.md / docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Complete trace

- **Public tool/action + schema** — `sign_marketing_contract`, `price_hta`, `roll_forward_contract`, `cancel_forward_contract`, `claim_force_majeure`.
- **Registration and availability predicate** — Advanced-systems registry; open contract and remaining quantity gates.
- **Handler** — `signForwardContract` uses engine price/premium; roll/cancel flow through band-validated outcomes.
- **Engine mutation / Night caller** — `settleDueForwardContracts` settles deliveries/shortfalls in `market-system.ts`.
- **Persisted state and invariants** — Contract/receivable state validated at commit.
- **Observation/alert** — `namedDeadlines` publishes delivery/payment; roll/cancel return `ignoredFeeOverride`.
- **Ledger/NAV settlement** — Cash/receivable post once.
- **Exact source symbol / evidence class** — engine/marketing-contracts.ts#settleDueForwardContracts, engine/observe-alerts.ts#namedDeadlines — source-verified

## Stage verdict

Fully functional after the roll/cancel fee fixes.

## Findings touching this stage

None open. **F21-01 and F21-02 are FIXED** (published fee bands now bound caller overrides).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_CURE_DAYS`, `src/farmbench/engine/reputation.ts#regulatorStandingView`. Historical stage analysis above is retained; no runtime probe was run.
