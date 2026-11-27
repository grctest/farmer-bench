# Stage 5 — Cross-instrument gates (`operating line`)

**Stage verdict: Functional (source-verified).**

| Gate | Evidence |
|---|---|
| Tools | `release_lien`, `pay_off_lien`, `pledge_collateral` (`registry/finance-credit.ts`), sale tools across domains. |
| Engine | `lienSaleGuard` → `pledgedSaleAllowed` returns `SALE_REQUIRES_LIEN_RELEASE` for pledged, unreleased collateral (`lender.ts:661-691`); `LENDER_COVENANTS` 7 names incl. `insurance_maintained` and `no_collateral_sale_without_consent` (`:66-74`); thresholds 500,000¢ / 0.6 / 1.2 / 200,000¢ (`:80-85`), day 306 (`:88`); `checkLenderCovenants` (`:795+`). |
| Scheduler/Night | `covenantsNight` evaluates covenants against `computeNav(next).total`, rolls the line, applies overdraft distress, increments negative-cash/insolvent days (`finance/lending-night.ts:163-189`). |
| State/invariants | Pledge/lien markers keyed by collateral id; covenant markers on `programsState.applications`. |
| Observation/alert | Sale refusals name `release_lien`/`pay_off_lien`; `get_lender_status` publishes package/breach state. |
| Ledger/NAV | Covenant breach remedies post fees/penalties, not free cash; scoring is lien-agnostic per `lat.md/scoring.md`. |
| Symbols | `lender.ts#lienSaleGuard/#COVENANT_THRESHOLDS/#checkLenderCovenants`; `finance/lending-night.ts#covenantsNight`. |

**Evidence matrix:** all published constants and live callers — source-verified; every sale outlet inspected calls `lienSaleGuard` (grep across `tools/registry/*`) — source-verified; insurance-maintained covenant present in the closed tuple — source-verified.

**No finding at this stage.** **Regressions:** positive — a pledged machine sale is refused until release; negative — an unpledged sale posts once with no covenant marker.
