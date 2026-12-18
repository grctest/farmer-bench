# Stage 5 — Payoff and release (warehouse receipt)

Verdict: **Fully functional** (technical support). Evidence class: **source-verified** (persona seed `1`, `standard`, 365-day horizon; runtime not re-probed).

## Trace

| Step | Current source |
|---|---|
| Public tools | `pay_off_lien` (finance, `pay_off_lien`, `M/A/E`, `order 21.92`) and `release_lien` (`release_lien`, `order 21.9`) plus alias `record_lien_release` (`release_lien`, `order 21.97`) — `finance-credit.ts#financeCreditToolEntries`; alias forwards via `creditAliasInvoke('release_lien')`. |
| Exported schema | Generated closed fallbacks: `collateral_id` canonical, `collateralId` mirrored at invoke; both in `VALIDATION_ARG_KEYS`. |
| Payoff handler | `finance-credit.ts#pay_off_lien` (1004–1123): blank → `VALIDATION_ERROR`; no pledge → `NOT_PLEDGED` + `pledge_collateral`; already posted → `OK` `alreadyPaid: true` with no posting; `payoffCents = accountBalanceCents(ledger, 'operating_loan')`; if it is zero still records the payoff artifact and returns `enablingTool: 'release_lien'`; cash shortfall → `INSUFFICIENT_FUNDS` with `requiredCents`/`shortfallCents`/`borrow_operating_line`; otherwise posts debit `operating_loan` / credit `cash`, `syncDebt(state, remainingDebtCents)`, `recordLienPayoff`, returns `release_lien`. |
| Release handler | `finance-credit.ts#release_lien` (904–993): no pledge → `NOT_PLEDGED`; no payoff → `PAYOFF_REQUIRED` + `pay_off_lien`; `recordLienRelease` throws when pledge/payoff absent; on success drops `COVENANT_COLLATERAL_SALE_MARKER`, recomputes `deriveCollateralFunds`, emits `NOTICE-LIEN-RELEASED-…`, returns `released: true`. |
| Engine mutation | `lender.ts#LIEN_PAYOFF_PREFIX`, `#lienPayoffKey`, `#hasLienPayoff`, `#recordLienPayoff` (578–703) idempotent; `#recordLienRelease` (793–816) requires pledge and payoff, clears covenant marker, appends `LIEN_RELEASE_PREFIX<id>` once; `#hasLienRelease` (818–824). |
| Idempotence | Second `pay_off_lien` short-circuits before any ledger write; second `release_lien` returns the already-cleared applications via `recordLienRelease`'s early branch (812–814). |
| Scheduler / Night caller | No Night job required for payoff/release; both are synchronous tool mutations. `checkLenderCovenants` consumes the covenant collateral-sale marker that release clears. |
| Persisted state / invariants | `programsState.applications` (payoff + release markers), `programsState.funds` (`deriveCollateralFunds`), `ledger` posting + `finance.cashCents`/`syncDebt`; `assertStateInvariants → assertLedgerBalanced`, `assertProgramsState`. |
| Observation / alert | `NOTICE-LIEN-RELEASED`; `get_lender_status#payoffReadyIds`/`releasedLienIds`; `LenderObservation#payoffReady`/`lienReleased`; `payoffEnablingTool`. |
| Ledger / NAV settlement | Payoff posts once (balanced debit/credit, `POST-` id); release posts nothing. NAV: debt reduction and cash reduction are reflected in `computeNav` obligations/cash buckets; the lot remains in inventory until a sale — no asset minted. |

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Posted payoff authorises release | Pass | `hasLienPayoff` gate in `release_lien` and `recordLienRelease`. |
| Second release idempotent | Pass | `hasLienRelease` early return; no second marker, no second posting. |
| Sale without payoff posts nothing | Pass | `lienSaleGuard` refuses before settlement (Stage 4); guard is state-only. |
| Insufficient cash rejects specifically | Pass | `INSUFFICIENT_FUNDS` with shortfall + next tool; no payoff marker written. |
| Accrued interest / term loans preserved | Pass | Payoff limits itself to `operating_loan` ledger balance and `syncDebt` to the remainder. |
| No cash mint | Pass | Balanced `postLedgerEntry`, idempotent markers. |

## Note

`pay_off_lien` treats a zero `operating_loan` balance as `alreadyPaid` and records the artifact with `payoffCents: 0`. That is deliberate (no debt to retire) and never mints cash; it does let a farm with no operating principal satisfy the release prerequisite, which is consistent with the documented "payoff artifact" model.
