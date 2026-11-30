# Stage 5 — Covenants

**Verdict:** Partially functional. **Evidence:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `finance-credit.ts#file_lender_package/#pledge_collateral/#release_lien`; `finance.ts#get_lender_status` | one entry each, M/A/E | source-verified |
| Reachable | `lender.ts#borrowingBaseCents/#eligibleCollateralCents/#lienSaleGuard` | state/catalog-derived | source-verified |
| Executed | `checkLenderCovenants/#covenantRemedy` Night | live | source-verified |
| Effective | headroom/review window/rollover/standing band | state-derived on mutating path | source-verified |
| Observable | `get_lender_status` | visible | source-verified |
| Settled | collateral/lien ledger once | source-verified |
| Repeatable | parity across crop/machine/lot disposals | source-verified |

## Complete trace

Covenant tests/remedies and collateral headroom are live; all sale/disposal outlets share `lienSaleGuard`. The read-only what-if branch recomputes covenants from caller inputs and returns the same shape as the recorded status (only `whatIf` differs), which is **V34-02 (Medium)**. Three of its caller keys are blocked by the closed schema but the main ones are admitted.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — see the current-status gap in `findings-and-fixes.md`. Current relevant symbols: `src/farmbench/engine/credit.ts#emergencyMicroDistressReason`, `src/farmbench/engine/credit.ts#lenderStandingTermFactor`, `src/farmbench/engine/lender.ts#warehouseReceiptKey`. Historical stage analysis above is retained; no runtime probe was run.
