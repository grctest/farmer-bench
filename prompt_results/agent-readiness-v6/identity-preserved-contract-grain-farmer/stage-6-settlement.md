# Stage 6 — Settlement

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All named tools resolve to exactly one registry entry with matching actions/aliases. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Phase locks, domain prerequisites, capacity and inventory/cash gates let a correct agent arrive without hidden state. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Dispatcher validation/normalization routes to the real handler; work orders bind resources or queue with an activation path. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | `identityPreservedSettlementCents`/`maltingBarleySettlementCents` derive IP premium vs failed-lot discount; all outlets share identity/quality/lien/delivery gates; caller prices rejected. | src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents; src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents | source-verified | Pass |
| Observable / recoverable | Observations, status reads, deadlines and enabling tools disclose prerequisites; rejections are specific and non-destructive. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Cash/inventory post once; invariants validate state at commit and across the next tick. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; persona economics not verifiable (committed-artifact). | README.md / docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Complete trace

- **Public tool/action + schema** — `settle_specialty_contract` (M/A/E) vs `sell_spot` (E), `settle_elevator`, `sell_direct`, crop-sale redirect.
- **Registration and availability predicate** — Settlement requires real `lotId`, bounded quantity and signed contract.
- **Handler** — `identityPreservedSettlementCents`/`maltingBarleySettlementCents` compute price; `sellSpotLot` consumes lot.
- **Engine mutation / Night caller** — Night delivery misses via `applyDeliveryWindowMisses`.
- **Persisted state and invariants** — One cash/inventory/receivable posting; validated at commit.
- **Observation/alert** — Deadline gap is F25-01; rejections specific.
- **Ledger/NAV settlement** — Cash/receivable posted once; NAV updated.
- **Exact source symbol / evidence class** — engine/specialty-contracts.ts, engine/market-sale-paths.ts, engine/markets.ts#sellSpotLot, engine/market-system.ts#applyDeliveryWindowMisses, engine/lender.ts#lienSaleGuard — source-verified

## Stage verdict

Fully functional on settlement truth; the only open issue is the missed deadline alert (F25-01).

## Findings touching this stage

- **F25-01 (Medium)** can cause an unnoticed delivery-window miss.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop`, `src/farmbench/engine/lender.ts#hasWarehouseReceipt`. Historical stage analysis above is retained; no runtime probe was run.
