# Verification — Co-op and price-hedging farmer

Current-source re-run (rerun3 / batch-047). Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days.

## Method and labels

- **source-verified** — direct reads of named registry/engine symbols and their live callers in current `src/`.
- **committed-artifact** — dated reference baseline; not proof that today's source behaves identically at runtime.
- **historical** — prior leads retained only where current source reconfirms them.
- **runtime-probed** — none. No fixed-seed dispatcher probe, no `bun test`/check chain, no live model provider (no operator authorization).

## Per-finding re-verification

| Finding | Prior status | Current-source check | Result |
|---|---|---|---|
| F21-01 | Open (Medium) | `contractRollOutcome` uses `DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU`, validates against `CONTRACT_FEE_BANDS.htaRoll`, sets `ignoredFeeOverride`. | FIXED — removed from open findings |
| F21-02 | Open (Medium) | `contractCancelOutcome` defaults to `htaShortfallCancellationFeeCentsPerBu() * quantity`, validates `CONTRACT_FEE_BANDS.htaShortfallCancellation`. | FIXED — removed from open findings |
| F21-03 | Open (Low) | `advanced-systems.ts#settle_negotiated_sale` still falls back to `numberArg(input, 'quantity', lot.quantity)`. | Still open |
| V21-01 | Fixed | `negotiatedSalePriceWithinBand` is called before `sellSpotLot`; caller price ignored. | Remains fixed |

## Symbol and caller checks

| Checked symbol / behavior | Current-source result | Class |
|---|---|---|
| contractRollOutcome / contractCancelOutcome | Both present in `engine/marketing-contracts.ts` with band validation and `ignoredFeeOverride`. | source-verified |
| settleDueForwardContracts live caller | Called from `engine/market-system.ts` Night pass. | source-verified |
| settleOptionPosition / futuresSettlementEntries | Live callers in `financial-lifecycle.ts` and `market-system.ts`. | source-verified |
| settleDueCoopCapitalCalls / writeDownCoopFailure | Live callers in `engine/finance/lending-night.ts`. | source-verified |
| patronageNight | Live caller in `engine/finance-system.ts`. | source-verified |
| 294 prompt symbol references | All referenced symbols still resolve in current `src/` (0 missing). | source-verified |

## Claims deliberately not made

- No assertion that any dispatcher path executed successfully at runtime.
- No claim of seed-1 or persona profitability; the committed reference marks seeds 1–3 unprofitable (**committed-artifact**).
- No claim that a helper, constant, or notice without a live caller constitutes an implemented loop.

## Sources read

lat.md/agent-readiness.md, lat.md/remediation-state.md, lat.md/code-quality-improvements.md, lat.md/tool-catalog.md, lat.md/tool-plumbing.md, lat.md/tools.md, lat.md/navigation.md, lat.md/state-model.md, lat.md/state-seams.md, lat.md/invariants.md, lat.md/season-workflows.md; src/farmbench/tools/registry.ts, src/farmbench/tools/input-schema-fallbacks.ts, src/farmbench/runner/dispatcher.ts, src/farmbench/engine/observe.ts, src/farmbench/engine/scoring.ts, src/farmbench/engine/state/invariants.ts. Also lat.md/community-welfare.md, lat.md/marketing-channels.md, lat.md/enterprise-economics.md, lat.md/events-markets.md, lat.md/finance.md, lat.md/finance-night.md, lat.md/scoring.md, lat.md/catalog-domains.md; tools/registry/finance.ts, tools/registry/markets.ts, tools/registry/advanced-systems.ts, engine/coop.ts, engine/coop-system.ts, engine/marketing-contracts.ts, engine/options.ts, engine/negotiation.ts, engine/reputation.ts, engine/market-system.ts, engine/financial-lifecycle.ts, engine/state/invariants-advanced-systems.ts.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_CURE_DAYS`, `src/farmbench/engine/reputation.ts#regulatorStandingView`; changed files `src/farmbench/engine/market-system.ts`, `src/farmbench/engine/coop-system.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/tools/registry/markets.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
