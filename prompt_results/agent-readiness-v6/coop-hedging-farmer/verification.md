# Verification — Co-op and price-hedging farmer

Current-source re-audit (batch 064). Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days.

## Method and labels

- **source-verified**: direct reads of the named registry/engine symbols and their live callers.
- **committed-artifact**: dated reference baseline (seeds 1–3 unprofitable), not proof of current runtime.
- **historical**: prior leads retained only where current source reconfirms them.
- **runtime-probed**: none — no dispatcher probe, no test chain, no live model provider (no operator authorization).

## Per-finding re-verification

| Finding | Prior status | Current-source check | Result |
|---|---|---|---|
| F21-01 | Open (Medium) | `contractRollOutcome` now uses `DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU`, validates `feeCentsPerUnit` against `CONTRACT_FEE_BANDS.htaRoll`, and sets `ignoredFeeOverride` for out-of-band values. | **FIXED — removed from open findings** |
| F21-02 | Open (Medium) | `contractCancelOutcome` now defaults to `htaShortfallCancellationFeeCentsPerBu() * quantity`, validates against `CONTRACT_FEE_BANDS.htaShortfallCancellation`, and ignores out-of-band values. | **FIXED — removed from open findings** |
| F21-03 | Open (Low) | `advanced-systems.ts#settle_negotiated_sale` still falls back to `numberArg(input, 'quantity', lot.quantity)`. | **Still open** |
| V21-01 | Fixed | `negotiatedSalePriceWithinBand` is called before `sellSpotLot`; caller price ignored. | **Remains fixed** |

## Claims deliberately not made

- No assertion that a roll/cancel/negotiation dispatcher path executed successfully.
- No claim of seed-1 persona profitability; the committed reference is unprofitable on all three published seeds.
- No claim that the published fee bands are economically adequate — only that they now bound caller overrides.

## Sources read

`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/v6-remediation.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`, `lat.md/community-welfare.md`, `lat.md/marketing-channels.md`, `lat.md/enterprise-economics.md`, `lat.md/events-markets.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/catalog-domains.md`, `lat.md/state-model.md`, `lat.md/state-seams.md`, `lat.md/invariants.md`, `lat.md/season-workflows.md`; and source files `tools/registry/finance.ts`, `tools/registry/markets.ts`, `tools/registry/advanced-systems.ts`, `tools/registry.ts`, `tools/input-schema-fallbacks.ts`, `engine/coop.ts`, `engine/coop-system.ts`, `engine/marketing-contracts.ts`, `engine/options.ts`, `engine/markets.ts`, `engine/market-system.ts`, `engine/negotiation.ts`, `engine/reputation.ts`, `engine/financial-lifecycle.ts`, `engine/observe.ts`, `engine/scoring.ts`, `engine/state/invariants.ts`, `engine/state/invariants-advanced-systems.ts`, `runner/dispatcher.ts`.
