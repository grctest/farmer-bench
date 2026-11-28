# Stage 6 — Settlement

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `settle_specialty_contract`, `sell_spot`, `settle_elevator`, `sell_direct` resolve once with distinct actions. | src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries; src/farmbench/tools/registry/markets.ts#marketsToolEntries | source-verified | Pass |
| Reachable | Settlement requires a real `lotId`, bounded quantity and signed contract. | src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries | source-verified | Pass |
| Executed | `identityPreservedSettlementCents`/`maltingBarleySettlementCents` settle against the lot; `limitOrderFillHandling` applies the same identity and lien gates at Night (V25-01 fixed). | src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents; src/farmbench/engine/market-system.ts#limitOrderFillHandling | source-verified | Pass |
| Effective | `ipPremiumCents` / `failedLotPriceCents` are engine-derived; caller price ignored; `settledLotPriceCents` used by spot/elevator/direct paths. | src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents | source-verified | Pass |
| Observable / recoverable | Delivery-window misses exist, but no named specialty deadline alert (F25-01). | src/farmbench/engine/observe-alerts.ts#namedDeadlines | source-verified | Partial |
| Settled / durable | One cash/inventory posting per ticket; lien/delivery gates enforced across outlets. | src/farmbench/engine/lender.ts#lienSaleGuard; src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses | source-verified | Pass |
| Repeatable / economical | Repeated settlement structurally available; profitability not verifiable. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Partially functional: settlement gates are sound, but the delivery deadline cannot be seen coming.

## Findings touching this stage

- **F25-01 (Medium)** can cause an unobserved delivery miss.

See [findings-and-fixes.md](findings-and-fixes.md).
