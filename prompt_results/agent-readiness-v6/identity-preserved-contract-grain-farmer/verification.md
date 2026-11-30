# Verification — Identity-preserved / malting-barley contract grower

Current-source re-run (rerun3 / batch-047). Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days.

## Method and labels

- **source-verified** — direct reads of named registry/engine symbols and their live callers in current `src/`.
- **committed-artifact** — dated reference baseline; not proof that today's source behaves identically at runtime.
- **historical** — prior leads retained only where current source reconfirms them.
- **runtime-probed** — none. No fixed-seed dispatcher probe, no `bun test`/check chain, no live model provider (no operator authorization).

## Per-finding re-verification

| Finding | Prior status | Current-source check | Result |
|---|---|---|---|
| F25-01 | Open (Medium) | `specialtyContractDeadlines` defined in `markets-specialty.ts` with zero callers; `namedDeadlines` scans only `state.market.contracts`. | Still open |
| V25-01 | Fixed | `limitOrderFillHandling` calls `lienSaleGuard` and `specialtyIdentityGates` before `sellSpotLot`. | Remains fixed |

## Symbol and caller checks

| Checked symbol / behavior | Current-source result | Class |
|---|---|---|
| specialtyContractDeadlines callers | Definition only; no import anywhere under `src/`. | source-verified |
| namedDeadlines scope | Iterates `state.market?.contracts ?? []` and option positions; no `signedSpecialtyContracts`. | source-verified |
| specialtyIdentityGates / identityPreservedSettlementCents | Live in `engine/specialty-contracts.ts`, called by settlement handlers. | source-verified |
| All prompt symbol references | All resolve in current source (0 missing). | source-verified |

## Claims deliberately not made

- No assertion that any dispatcher path executed successfully at runtime.
- No claim of seed-1 or persona profitability; the committed reference marks seeds 1–3 unprofitable (**committed-artifact**).
- No claim that a helper, constant, or notice without a live caller constitutes an implemented loop.

## Sources read

lat.md/agent-readiness.md, lat.md/remediation-state.md, lat.md/code-quality-improvements.md, lat.md/tool-catalog.md, lat.md/tool-plumbing.md, lat.md/tools.md, lat.md/navigation.md, lat.md/state-model.md, lat.md/state-seams.md, lat.md/invariants.md, lat.md/season-workflows.md; src/farmbench/tools/registry.ts, src/farmbench/tools/input-schema-fallbacks.ts, src/farmbench/runner/dispatcher.ts, src/farmbench/engine/observe.ts, src/farmbench/engine/scoring.ts, src/farmbench/engine/state/invariants.ts. Also lat.md/compliance-trade.md, lat.md/crop-operations.md, lat.md/crops.md, lat.md/marketing-channels.md, lat.md/events-markets.md, lat.md/machinery-labor.md, lat.md/scheduler.md, lat.md/tool-domains.md; tools/registry/markets-specialty.ts, tools/registry/markets.ts, tools/registry/inputs.ts, tools/registry/field-work.ts, tools/registry/sprayer-hygiene.ts, engine/specialty-contracts.ts, engine/input-market.ts, engine/crop-nutrients.ts, engine/crop-quality.ts, engine/crop-completion.ts, engine/market-sale-paths.ts, engine/market-system.ts, engine/observe-alerts.ts, engine/observe.ts.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop`, `src/farmbench/engine/lender.ts#hasWarehouseReceipt`; changed files `src/farmbench/engine/crop-quality.ts`, `src/farmbench/engine/crop-completion.ts`, `src/farmbench/engine/market-system.ts`, `src/farmbench/tools/registry/markets-specialty.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
