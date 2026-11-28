# Verification — Identity-preserved / malting-barley contract grower

Current-source re-audit (batch 064). Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days.

## Method and labels

- **source-verified**: direct reads of `lat.md/` docs and named registry/engine symbols plus an `src`-wide caller search for the stale helper.
- **committed-artifact**: reference baseline marks seeds 1–3 unprofitable; not proof of runtime.
- **historical**: prior leads retained only where reconfirmed.
- **runtime-probed**: none (no dispatcher probe, test chain, or model provider).

## Per-finding re-verification

| Finding | Prior status | Current-source check | Result |
|---|---|---|---|
| F25-01 | Open (Medium) | `specialtyContractDeadlines` definition exists; `grep -rn` over `src/` found no caller. `namedDeadlines` iterates `state.market.contracts` only. | **Still open** |
| V25-01 | Fixed | `market-system.ts#limitOrderFillHandling` calls `lienSaleGuard` and `specialtyIdentityGates`. | **Remains fixed** |
| V25-02 | Fixed | `input-market.ts#refugeOrderGate` ignores caller attestations. | **Remains fixed** |
| V25-03 | Fixed | Fallback entry includes delivery-day aliases. | **Remains fixed** |
| V25-05 / V25-06 | Fixed | Receipt/fine gate and duplicate-sign id return present. | **Remain fixed** |

## Claims deliberately not made

- No claim that a specialty contract dispatcher sequence executed successfully.
- No claim of persona profitability; economics unverified and reference unprofitable.

## Sources read

`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/v6-remediation.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/tool-domains.md`, `lat.md/navigation.md`, `lat.md/compliance-trade.md`, `lat.md/crop-operations.md`, `lat.md/crops.md`, `lat.md/marketing-channels.md`, `lat.md/events-markets.md`, `lat.md/machinery-labor.md`, `lat.md/scheduler.md`; and source files `tools/registry/markets-specialty.ts`, `tools/registry/markets.ts`, `tools/registry/inputs.ts`, `tools/registry/field-work.ts`, `tools/registry/sprayer-hygiene.ts`, `tools/input-schema-fallbacks.ts`, `engine/specialty-contracts.ts`, `engine/input-market.ts`, `engine/crop-nutrients.ts`, `engine/crop-quality.ts`, `engine/crop-completion.ts`, `engine/crop-operations.ts`, `engine/marketing-contracts.ts`, `engine/market-sale-paths.ts`, `engine/markets.ts`, `engine/market-sale-redirect.ts`, `engine/lender.ts`, `engine/market-system.ts`, `engine/observe.ts`, `engine/observe-alerts.ts`, `engine/state/invariants.ts`, `engine/scoring.ts`, `tools/registry.ts`, `runner/tool-validation.ts`, `tools/registry-types.ts`, `runner/dispatcher.ts`.
