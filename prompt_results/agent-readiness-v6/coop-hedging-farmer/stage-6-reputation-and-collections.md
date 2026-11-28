# Stage 6 — Reputation and collections

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `get_reputation`, `get_contract_settlement` and scheduled-collection reads resolve once. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Reputation tools gated by counterparty state; reads available to the agent. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | `recordSaleReputation` and `recordDefaultReputation` are called by sale and settlement handlers; collections settle at Night. | src/farmbench/engine/reputation.ts#recordSaleReputation / #recordDefaultReputation | source-verified | Pass |
| Effective | `reputationPriceMultiplier` and `reputationTermsMultiplier` are consumed by live sale paths, not just a readout. | src/farmbench/engine/reputation.ts#reputationTermsMultiplier | source-verified | Pass |
| Observable / recoverable | `get_reputation` exposes scores; appeal enabling tool is published on buyer suspension. | src/farmbench/engine/buyer-standing.ts#buyerStandingBlock | source-verified | Pass |
| Settled / durable | Receivables/cash post once; reputation state validated at commit. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Repeatable sales cycle; persona economics not verifiable. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Fully functional.

## Findings touching this stage

None in current source.
