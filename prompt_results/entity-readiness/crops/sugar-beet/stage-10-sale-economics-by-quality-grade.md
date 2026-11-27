# Stage 10 — Sale economics by quality grade (sugar_beet)

**Stage verdict:** Partially functional  
**Evidence class:** source-verified (direct file/symbol reads). No runtime probe was run; no dispatcher path was executed.

## Intent

Coop contract, grade discounts, no caller price, fallback without minting.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Live caller / path | Observed in source |
|---|---|---|---|---|
| Grade discounts at every outlet | source-verified | engine/grade-discounts.ts#GRADE_DISCOUNTS:21-65; market-sale-paths.ts#settledLotPriceCents:205-290 | sell_spot, sell_direct, sell_product, specialty outlets | one table, no caller override |
| Contract fallback | source-verified | timing-curves.ts#CONTRACT_GATED_CROPS:991-1016 / #contractSettlementMode:1027 / #CONTRACT_FALLBACK_FACTOR:1036 | sale decision | 0.8 spot fallback, not a hard gate |
| Value factor upsides | source-verified | crop-quality.ts#sugarBeetValueFactorForMeasuredQuality:284-296 | lot valueCentsPerUnit | capped at market quote - SB-01 |

## Complete trace

- Public tool/action and schema: see `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (single ordered registry, `providerVisibleTools` filters placeholders) and `src/farmbench/tools/registry.ts#exportToolSchemas`.
- Registration and availability: `src/farmbench/tools/registry.ts#availableToolsForState` filters by phase, `available` predicate and active domain; no duplicate name is registered for the cited action.
- Dispatcher: `src/farmbench/runner/dispatcher.ts#invokeTool` validates/normalizes args (`validateToolArgs`/`normalizeToolArgKeys`) and routes to the registered `invoke` handler; no dispatcher path was executed in this audit.
- Handler -> engine mutation: cited handler calls the named pure engine helper below and returns a new `FarmState`; caller-supplied economics are ignored where the engine derives them from state.
- Scheduler / Night: `src/farmbench/engine/tick.ts#runTick` drives phase ticks; `src/farmbench/engine/agronomy.ts` runs the Night storage/spoilage sweep at phase `night`.
- Persistence and invariants: state is immutable-folded; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` and `invariants-extra.ts` bound the relevant seams.
- Observation / ledger / NAV: `src/farmbench/engine/observe.ts#buildObservation` publishes the readout; `src/farmbench/engine/ledger.ts#postLedgerEntry` and `src/farmbench/engine/scoring.ts#computeNav` are the single cash and NAV authorities.

## Gaps and findings

SB-01 is the material economic gap: factor >1 cannot lift cash above the reference quote.
