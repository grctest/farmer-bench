# Stage 1 — Orientation (land and capital)

**Verdict:** Fully functional. The agent can see borrowing headroom, covenant state, payable wall, auction/lease deadlines, water/infrastructure standing and enabling tools.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Credit/lender status | `src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries`; `finance.ts#financeToolEntries` | source-verified | pass |
| Obligations / cash flow / NAV | `observability.ts` (`get_upcoming_obligations`, `project_cash_flow`, `get_nav_breakdown`); `run-config.ts` (`get_run_config`) | source-verified | pass |
| Land auctions | `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries` (`get_land_auctions`) | source-verified | pass |
| Observation | `src/farmbench/engine/observe.ts#buildObservation`; `scoring.ts#computeDetailedNav` | source-verified | pass |

## Complete trace

- **Exposed:** one entry per read; provider-visible; no shadow found.
- **Reachable:** read tools require no capital; open in planning phases.
- **Executed:** handlers derive from persisted finance/land state and catalogs.
- **Effective:** `borrowingBaseFromState`, covenant windows and deadlines are state-derived; no caller-supplied headroom is trusted.
- **Observable/recoverable:** alerts/deadlines name enabling tools via `noticeEnablingTool`; rejections specific and non-destructive.
- **Settled/durable:** read-only.
- **Repeatable/economical:** idempotent reads across the horizon.
- No open finding in this stage.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/lender.ts#recordWarehouseReceipt`, `src/farmbench/engine/lender.ts#hasWarehouseReceipt`, `src/farmbench/engine/infrastructure-assets.ts#COLD_STORE_FLOOD_PROTECTION_FACTOR`, `src/farmbench/engine/credit.ts#emergencyMicroDistressReason`. Historical stage analysis above is retained; no runtime probe was run.
