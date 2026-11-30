# Stage 4 — Payroll

**Verdict:** Fully functional. Wages accrue and post once through the Night pass, and an unfunded wage bill reaches the documented insolvency/credit distress path.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Payroll tools | `src/farmbench/tools/registry/labor-payroll.ts` | source-verified | pass |
| Night settlement order | `src/farmbench/engine/finance-system.ts#createFinanceSystem`; `finance/obligations-night.ts` | source-verified | pass |
| Insolvency accounting | `src/farmbench/engine/finance/lending-night.ts:163-179` (covenants, `insolventDays`) | source-verified | pass |
| Bankruptcy test | `src/farmbench/engine/scoring.ts#isBankrupt` | source-verified | pass |

## Complete trace

- **Exposed:** set-pay/wage tools registered once with state-derived wage bands.
- **Reachable:** union-advice freshness gate applies (`consultation.ts#unionRepLabourBlock`, consumed `labor-payroll.ts:51`).
- **Executed:** Night sweeps post wages/receivables/debt once and synchronize cash.
- **Effective:** unfunded wages raise insolvent days and covenant checks, not a silent negative.
- **Observable/recoverable:** `get_upcoming_obligations`, `get_credit_status`, notices disclose the payable wall.
- **Settled/durable:** ledger posts once; snapshots survive the year boundary.
- **Repeatable/economical:** a second payroll cycle posts a second (not duplicate) charge; economic solvency not re-probed.
- No open finding in this stage.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `advanceOwnerWellbeingTick`, `rollOwnerInjury`, `requiredHiredCoverageShare` (0 callers), `ownerWorkOutcome`. Historical stage analysis above is retained.
