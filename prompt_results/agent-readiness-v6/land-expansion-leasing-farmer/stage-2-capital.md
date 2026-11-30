# Stage 2 — Capital

**Verdict:** Fully functional. Credit decision/rate, term-loan service, operating line, collateral/liens and lender packages are all live with state-derived underwriting, caps and Night disbursement.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Underwriting/caps | `src/farmbench/engine/credit.ts#creditDecision:1`, `#creditRateBps` | source-verified | pass |
| Term loans / operating line | `src/farmbench/engine/finance.ts#issueTermLoan`, `#borrowOperatingLine`, `#serviceDueTermLoans` | source-verified | pass |
| Covenants / borrowing base / lien guard | `src/farmbench/engine/lender.ts#checkLenderCovenants`, `#borrowingBaseFromState`, `#lienSaleGuard` | source-verified | pass |
| Night interest/sweeps/covenants | `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight`, `#settlementSweepsNight`, `#covenantsNight` | source-verified | pass |

## Complete trace

- **Exposed:** credit tools registered once; required args for `request_credit`, `borrow_operating_line`, `file_lender_package`.
- **Reachable:** caller rating/price are ignored; denial has a documented micro-credit fallback.
- **Executed:** request → scheduled disbursement → debt/interest → covenant/remedy through the fixed Night order.
- **Effective:** collateral valuation and lien sale guards are state-derived; sale-block recovery path exists.
- **Observable/recoverable:** `get_credit_status`/`get_lender_status` disclose headroom and covenant windows.
- **Settled/durable:** debt sync and interest post once per Night.
- **Repeatable/economical:** a second draw works; payback not re-probed.
- No open finding in this stage.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/lender.ts#recordWarehouseReceipt`, `src/farmbench/engine/lender.ts#hasWarehouseReceipt`, `src/farmbench/engine/infrastructure-assets.ts#COLD_STORE_FLOOD_PROTECTION_FACTOR`, `src/farmbench/engine/credit.ts#emergencyMicroDistressReason`. Historical stage analysis above is retained; no runtime probe was run.
