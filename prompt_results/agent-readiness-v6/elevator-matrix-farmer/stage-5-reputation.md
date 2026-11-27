# Stage 5 — Reputation

**Stage verdict:** Partially functional · **Technical:** Partially functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

get_market_standing (*) and get_reputation (*): trace sale/default/delivery-miss effects into buyer standing, price and terms; verify a missed window changes later settlement rather than only emitting a notice.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/market-channels.ts#get_market_standing; src/farmbench/tools/registry/community.ts#get_reputation` | both read tools registered | source-verified |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS` | buyer/counterparty ids admitted | source-verified |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | read validation | source-verified |
| Handler | `src/farmbench/tools/registry/market-channels.ts#get_market_standing` | reads standing state | source-verified |
| Engine mutation | `src/farmbench/engine/reputation.ts#recordSaleReputation / #getReputationScore` | sale score and price multiplier helpers | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses` | Night miss updates marketSalePaths.counterpartyStanding | source-verified |
| Persisted state / invariants | `src/farmbench/engine/reputation.ts#getCounterpartyReputation` | reads state.reputation.counterparties, a different seam | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | standing observable | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/elevator.ts#elevatorSettlementWithReputation` | blended score reprices elevator settlement | source-verified |

## Positive path

A missed window changes settle_elevator terms because the handler blends the Miss standing seam with getReputationScore.

## Negative / guard path

sell_spot uses only getReputationScore, so the same miss does not change its terms (V30-02); no standing effect reaches Night limit-order fills.

## Exact citations

- `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses`
- `src/farmbench/tools/registry/logistics.ts#settle_elevator`
- `src/farmbench/engine/reputation.ts#getReputationScore`
- `src/farmbench/engine/reputation.ts#reputationPriceMultiplier`

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| V30-02 | Medium | standing parity gap. |
