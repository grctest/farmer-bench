# Stage 5 — Shortfall

A missed or short delivery must trigger a real shortfall charge or haircut through `contractSettlementCents`, not a notice-only warning. Forward shortfall is real; the specialty caller discount is clamped but still accepted.

## What works

- `FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT = 15` (`marketing-contracts.ts:131`); `settleDueForwardContracts` computes `shortfallQuantity` (`:1178-1179`), an adder `spotPrice + shortfallAdder` (`:1187-1195`) and posts a payable buyback (`:1204-1221`) with a standing marker (`:1244-1250`) and notice (`:1322`). Settlement nets `penaltyCents` from revenue (`:1330-1351`).
- `contractSettlementCents(quantity, price, discountCents)` (`specialty-contracts.ts:168`, re-exported at `market-sale-paths.ts:16`) is called at `markets-specialty.ts:1214-1218`, so a discount really reduces cash.
- `failedLotPriceCents` (`specialty-contracts.ts:297-299`) and `FAILED_LOT_DISCOUNT_CENTS_PER_BU = 40` (`:294`) provide a priced downgrade for a failed specialty lot, used by `identityPreservedSettlementCents` (`:322-340`).
- `applyDeliveryWindowMisses` (`market-system.ts:736-800`) posts an 8¢/unit cash penalty and docks standing for a missed delivery window, with an `enablingTool`-free notice but a real ledger entry.

## What is broken or missing for an AI agent

- `markets-specialty.ts:1206-1213` accepts a caller `discountCents`, clamps it with `clampSpecialtyDiscountCents` and applies the clamped value; only an out-of-band value is echoed into `ignoredArgs` (`:1212-1213`). A caller can therefore choose a *within-band* discount and reduce the payable amount — a bounded but real caller influence on settlement (F-03).
- No florist programme exists, so the persona cannot book a contract whose shortfall would be charged.
- `contractFallbackPriceCents` (`market-sale-paths.ts:20-22`) applies `CONTRACT_FALLBACK_FACTOR` from `timing-curves.ts` generically; there is no flower-specific fallback factor.
- Shortfall standing markers are keyed by the contract buyer (`marketing-contracts.ts:1244-1250`); no florist buyer id exists to receive one.

## How to fix

1. Derive `discountCents` from persisted lot evidence (grade/spec failure) instead of caller input at `markets-specialty.ts:1206-1213`; report all caller discount aliases as ignored.
2. Add the florist programme and buyer id so shortfall can be booked against a real contract.
3. Add a flower-specific fallback factor beside `CONTRACT_FALLBACK_FACTOR` (`market-sale-paths.ts:20-22`) with provisional provenance.

## Evidence

- `src/farmbench/engine/marketing-contracts.ts:131,1178-1250,1322,1330-1351`; `engine/specialty-contracts.ts:168,294,297-299,322-340`; `engine/market-sale-paths.ts:16,20-22`; `tools/registry/markets-specialty.ts:1206-1213`; `engine/market-system.ts:736-800`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1`, then `invokeTool('settle_specialty_contract', { contractId: '<florist>', discountCents: 100 })`. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-10); source-predicted: no such contract; on an analogue contract a within-band caller discount would be applied at `markets-specialty.ts:1206-1213`. [[lat.md/marketing-channels#Forward contracts and collections]]
