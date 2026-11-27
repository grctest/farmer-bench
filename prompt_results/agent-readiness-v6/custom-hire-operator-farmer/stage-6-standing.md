# Stage 6 — Standing

**Stage verdict:** Not functional · **Technical:** Not functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

Compare get_reputation/get_community before and after timely, late, failed and cancelled work; trace adjustReputation, neighbour standing, contractor price/terms and future quotes across all four service paths.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/community.ts#get_reputation / #get_community` | read tools registered | source-verified |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS` | counterparty/client ids admitted | source-verified |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | read validation only | source-verified |
| Handler | `src/farmbench/tools/registry/community.ts#get_reputation` | reads persisted reputation state | source-verified |
| Engine mutation | `src/farmbench/engine/reputation.ts#adjustReputation / #reputationPriceMultiplier` | helpers exist and price terms | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/custom-job-market.ts#acceptCustomJob` | no standing helper is invoked on any outcome | source-verified |
| Persisted state / invariants | `src/farmbench/engine/reputation.ts#adjustReputation / src/farmbench/engine/community.ts#adjustNeighbourStanding` | persist only when called by other domains | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | standing visible but unchanged by service outcomes | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/finance.ts#applyCustomWorkStandingHit / #recordCustomWorkSale` | both helpers have no live callers | source-verified |

## Positive path

Reputation reads reflect changes made by other domains (sales, compliance, community tools) and price future terms through reputationPriceMultiplier/reputationTermsMultiplier.

## Negative / guard path

For the custom-hire persona itself, timely, late, failed and cancelled jobs all leave standing unchanged; liability is charged without the corresponding durable effect (V26-02).

## Exact citations

- `src/farmbench/engine/reputation.ts#adjustReputation`
- `src/farmbench/engine/community.ts#adjustNeighbourStanding`
- `src/farmbench/engine/finance.ts#applyCustomWorkStandingHit`
- `src/farmbench/engine/finance.ts#recordCustomWorkSale`

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| V26-02 | High | no standing effect for service outcomes. |
