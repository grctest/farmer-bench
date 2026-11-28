# Stage 6 — Standing

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `get_reputation`, `get_community` resolve once; standing reads are phase `*`. | src/farmbench/tools/registry/community.ts#communityToolEntries | source-verified | Pass |
| Reachable | Standing changes arise from timely, late, failed and cancelled work through the public job tools. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | `acceptCustomJob` applies `customJobStanding` and `recordCustomWorkSale` (V26-02 fixed); cancellation applies its standing effect. | src/farmbench/engine/custom-job-market.ts#acceptCustomJob | source-verified | Pass |
| Effective | `adjustReputation`, `adjustNeighbourStanding`, `reputationPriceMultiplier` and `reputationTermsMultiplier` feed later quotes/prices. | src/farmbench/engine/reputation.ts#adjustReputation; src/farmbench/engine/community.ts#adjustNeighbourStanding | source-verified | Pass |
| Observable / recoverable | `get_reputation`/`get_community` expose before/after scores and standing hits. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Standing state persists; penalties have matching durable effects; invariants at commit. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Repeated jobs change standing; profitability not verifiable. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Fully functional.

## Findings touching this stage

None in current source.
