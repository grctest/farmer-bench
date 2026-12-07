# Stage 6 — Observation and alerts

**Stage verdict: fully functional.**

Both `get_lender_status` and `buildObservation` disclose the pledged lot, its value, payoff/release state and the next enabling tool. The prompt caveat WR-04 ("no receipt observation view") is stale in current source.

## Evidence matrix

| Gate | Evidence |
|---|---|
| Exposed | `get_lender_status` `finance.ts:1261` (phase `*`); observation built by `observe.ts#buildObservation`. |
| Reachable | Always available; lender observation appears only when a pledge, breach or default exists (`observe.ts:2876-2882`). |
| Executed | `finance.ts:1372-1389`; `observe.ts:2866-2911`. |
| Effective | Per pledged id: `valueCents` from `resolveCollateralValueCents`, `lienRelease`, `lienPayoff`, `pledged` (`finance.ts:1375-1381`); observation adds `warehouseReceipt`, `payoffReady`, `lienReleased` (`observe.ts:2897-2903`). |
| Observable | `receiptedGrainCents`, `advanceCents`, `payoffReadyIds`, `releasedLienIds`, `enablingTool:'get_lender_status'`, `payoffEnablingTool:'pay_off_lien'` (`observe.ts:2890-2910`). |
| Settled | Read-only; returns the input state unchanged. |
| Repeatable | Deterministic sorted collateral ids (`observe.ts:2869-2875`). |

## Trace

- Public tool: `get_lender_status`.
- Handler: computes borrowing base (`lender.ts:308`), package, covenants, then maps pledged ids to value/payoff/release (`finance.ts:1372-1381`).
- Observation slice: `lenderObservation` (`observe.ts:2866`).
- Persisted state: reads applications and inventory.
- Ledger/NAV: read-only.

## Assessment

The observation view exists and includes the receipt flag, so WR-04 is documentation drift rather than an open defect (WR-04 in findings, Low). One minor gap: `get_lender_status` does not include a `warehouseReceipt` flag per pledged collateral, though `buildObservation` does; not material because the receipt is required to pledge a lot.
