# Deadstock-versus-cull farmer — agentic readiness audit (v2)

**Lens.** Deadstock has only disposal deadlines and costs; saleable live culls are the only revenue path. Scope excludes general manure/compost credit except where disposal changes cash or compliance.

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

## Verdict

**Ready with minor contract gaps (source-verified).** Deadstock clocks and compliance are live, enforceable state changes (fines, health loss, nightly compounding); the live-cull gate rejects dead animals explicitly before any ledger entry; caller prices are ignored. Gaps are a dual rejection-code vocabulary and an echo-only transport-mortality field.

## Grounding

Non-test docs: root `README.md`, `lat.md/environmental-systems.md#Waste handling`, `lat.md/livestock.md#Herds`, `lat.md/livestock-systems.md#Welfare and husbandry`, `lat.md/compliance-trade.md#Food safety`, `lat.md/community-welfare.md#Animal care`, `lat.md/scoring.md#NAV and outcomes`, `lat.md/tool-catalog.md#Field and animals`, `lat.md/simulation.md#Phase clock`.

## Document index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Disposal and cull slices are distinct. |
| 2. Deadstock clock | [stage-2-deadstock-clock.md](stage-2-deadstock-clock.md) | 24-72 h deadline has live callers and enforcement. |
| 3. Compliance gate | [stage-3-compliance-gate.md](stage-3-compliance-gate.md) | Late disposal posts a fine and cuts health; not notice-only. |
| 4. Disposal path | [stage-4-disposal-path.md](stage-4-disposal-path.md) | `husbandry_task task:'dispose'` charges renderer/compost cost. |
| 5. Cull path | [stage-5-cull-path.md](stage-5-cull-path.md) | `saleGateForHerd` blocks deadstock before cash. |
| 6. Sale call | [stage-6-sale-call.md](stage-6-sale-call.md) | Engine quote authoritative; caller price rejected. |
| 7. Negative test | [stage-7-negative-test.md](stage-7-negative-test.md) | Explicit rejection, no cash (source-verified, not probed). |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Real cull cash; no probe; reference lens exists. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | F-01..F-03. |

## Cross-cutting source facts

- `deadStockDeadlineHours`/`deadStockCompliance` defined at `src/farmbench/engine/waste-system.ts:239,252`; live callers at `src/farmbench/engine/livestock-husbandry.ts:1380,1415,1448-1449` and `src/farmbench/engine/observe-views.ts:894`.
- `saleGateForHerd` at `src/farmbench/engine/livestock-cohorts.ts:1493`; authoritative gate `livestockSaleGate` at `src/farmbench/engine/livestock-sale-gate.ts:274` (deadstock branch `:380-397`).
- `sellLivestock` at `src/farmbench/tools/livestock/registry-livestock.ts:2151` with its own deadstock guard at `:2268-2289`.
