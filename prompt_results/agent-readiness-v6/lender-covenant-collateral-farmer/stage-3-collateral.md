# Stage 3 — Collateral (lender-covenant farmer)

Stage verdict: **Partially functional.** Evidence: **source-verified**.

## Scope
`pledge_collateral`, `release_lien`, `request_credit collateralId=...`, `borrow_operating_line`: asset-derived vs caller-stated value, pending pledges, headroom, duplicate pledges/releases, lien-sale guards on every outlet, release recovery.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `pledge_collateral:678`, `release_lien:768`, aliases `:1188,1197`; `borrow_operating_line:259`. | source-verified |
| Reachable | Payoff artifact gates release; pledge requires eligible asset. | source-verified |
| Executed | `recordCollateralPledge:503`, `recordLienRelease:615`, `borrowingBaseFromState:171`. | source-verified |
| Effective | Zeroed collateral classes (M-43-1); notice-id reuse (M-43-2); lien guards at `lienSaleGuard:663`. | source-verified |
| Observable/recoverable | `get_lender_status` discloses base/headroom and enabling tools. | source-verified |
| Settled/durable | Pledge/lien markers persist; `assertStateInvariants:115`. | source-verified |
| Repeatable/economical | Release then re-pledge reuses id today (M-43-2). | source-verified |

## Complete trace
- **Tool/action/schema:** `pledge_collateral(assetId, ...)`, `release_lien(assetId, payoffArtifact)`, `request_credit(product, collateralId?)`, `borrow_operating_line(amount)`.
- **Registration/availability:** `finance-credit.ts:678,768,1188,1197`; `finance.ts:259`; `TOOL_REGISTRY:579`.
- **Handler:** finance-credit handlers.
- **Engine mutation:** `lender.ts#eligibleCollateralFromState:143`, `#borrowingBaseFromState:171`, `#recordCollateralPledge:503`, `#recordLienRelease:615`, `#lienSaleGuard:663`.
- **Scheduler/Night caller:** Night interest/rollover consumes pledged state.
- **Persisted state/invariants:** lien markers, notice rows; `assertStateInvariants:115`.
- **Observation/alert:** `get_lender_status:1060`; `buildObservation:2702`.
- **Ledger/NAV:** operating-line draws post cash/debt via `postLedgerEntry:141`.
- **Exact symbols:** `src/farmbench/engine/lender.ts:143,154,163,165,171,503,615,663`; `src/farmbench/tools/registry/finance-credit.ts:351,438,678,741,768,828`.

## Positive path
Pledge an owned parcel; assert borrowing base rises and a distinct notice id is posted.

## Negative / guard path
Sell a liened asset through any outlet; assert `lienSaleGuard` rejection. Known gaps: identified livestock cannot raise the base (M-43-1); same-day release/re-pledge reuses notice id (M-43-2).

## Findings raised in this stage
M-43-1 (Medium), M-43-2 (Medium).

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — M-43-1, M-43-2 remain open in current source. Current relevant symbols: `src/farmbench/engine/credit.ts#emergencyMicroDistressReason`, `src/farmbench/engine/lender.ts#recordWarehouseReceipt`, `src/farmbench/engine/lender.ts#hasWarehouseReceipt`. Historical stage analysis above is retained; no runtime probe was run.
