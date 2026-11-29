# Findings and fixes — Diversified / ancillary-income farmer (re-run)

**Re-run metadata:** Fully re-derived from current source at `b170effb` (2026-11-28). The prior table (`265dcc16`, re-run `b22a8a34`) was re-verified symbol-by-symbol; **both open gaps still reproduce**. Regression scenarios are **proposed, not executed**. Evidence **source-verified** unless labelled otherwise.

| ID | Severity | Stage | Grounded finding (current source) | Exact current source path / symbol | Evidence | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|---|
| F18-01 | Medium | 6 | With insufficient cash, `retire_enterprise target=energy` clears all `energySites` (`diversification.ts:734-737`) so `diversifiedDecommissionLiabilityCents(state)` becomes zero, while `accounts_payable` still holds the unpaid decommission balance. Result reports `unpaidDecommissionCents` (745) but no state field or NAV bucket carries the residual obligation after site removal. | `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries:675-747`; `src/farmbench/engine/diversified-enterprises.ts#diversifiedDecommissionLiabilityCents:397` | source-verified | Keep the unpaid liability as a recorded state field until the payable is cleared, or derive the readout from `accountBalanceCents(state.ledger,'accounts_payable')`; include it in terminal NAV. | Pay the full payable at retirement; assert both state readout and ledger payable reach zero. | Retire with zero cash; assert residual decommission liability remains observable and in NAV instead of disappearing with the site. |
| F18-02 | Medium | 4 | `settleBiogasRevenue` credits `other_income` for the digestate coproduct's book value without a matching cost-of-production charge (`diversified-enterprises.ts:1035-1051`), so annual settlement raises income and inventory value without cash. The DIGESTATE lot is real and later consumed by `applyDigestate`, but income is recognized at settlement rather than at use. | `src/farmbench/engine/diversified-enterprises.ts#settleBiogasRevenue:999-1088` / `#applyDigestate:1091-1201` | source-verified | Book digestate value only when the produced lot is consumed (`applyDigestate`), or add a matching production-cost debit at settlement so net income reflects a real cost and cash basis. | Settle biogas, consume the digestate lot, assert net income ties to cash plus realized coproduct use. | Settle with no herd/digestate use; assert no inventory or `other_income` value appears from the coproduct alone. |

## Re-statused prior findings

- **F18-01 — STILL OPEN (source-verified).** `retire_enterprise` energy branch pays payable up to cash and reports `unpaidDecommissionCents` (682-746) but still clears `energySites` (736), so a state-derived liability readout is zero while the ledger payable remains.
- **F18-02 — STILL OPEN (source-verified).** `settleBiogasRevenue` credits `other_income` for digestate value and debits `inventory` at settlement (1035-1051); the lot is real and consumed by `applyDigestate`.

## Now-fixed items (resolved since earlier audits, re-verified current)

- None newly resolved in this re-run window. Both current findings remain open at their prior severities. **source-verified.**
- Power-export canonical/alias pair re-verified (`diversification.ts:250-352`, caller price/quantity ignored via `ignoredArgs`); not a finding. **source-verified.**
