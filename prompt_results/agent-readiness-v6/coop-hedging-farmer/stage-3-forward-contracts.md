# Stage 3 — Forward contracts

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `sign_marketing_contract`, `price_hta`, `roll_forward_contract`, `cancel_forward_contract`, `claim_force_majeure` resolve once. | src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries | source-verified | Pass |
| Reachable | Contract tools gated by market domain, open contract and remaining quantity. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | `signForwardContract` uses engine price and premium; `settleDueForwardContracts` settles deliveries and shortfalls at Night. | src/farmbench/engine/marketing-contracts.ts#signForwardContract / #settleDueForwardContracts | source-verified | Pass |
| Effective | `FORWARD_PREMIUM_BPS`, `FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT` and `BUYER_DEFAULT_HAIRCUT_PCT` are engine authorities. Roll/cancel fees were previously caller-controlled but are now published-fee bounded (F21-01/02 fixed). | src/farmbench/engine/marketing-contracts.ts#contractRollOutcome / #contractCancelOutcome | source-verified | Pass (fixed) |
| Observable / recoverable | Contract deadlines and payments published by `namedDeadlines`; cancellation/roll returns fee detail and `ignoredFeeOverride`. | src/farmbench/engine/observe-alerts.ts#namedDeadlines | source-verified | Pass |
| Settled / durable | Receivables/cash post once; contract state validated at commit. | src/farmbench/engine/state/invariants-advanced-systems.ts#assertAdvancedSystemsState | source-verified | Pass |
| Repeatable / economical | Second contract cycle available; profitability not verifiable. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Fully functional in current source after the roll/cancel fee fixes.

## Findings touching this stage

None open. **F21-01 and F21-02 are FIXED** (published fee bands now bound caller overrides).
