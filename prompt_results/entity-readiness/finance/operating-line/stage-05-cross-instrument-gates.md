# Stage 5 — Cross-instrument gates (operating line)

Verdict: **pass** — covenants, lien release and insurance requirements are state-derived and gate sales/payments. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `LENDER_COVENANTS` includes insurance_maintained + no_collateral_sale_without_consent | source-verified | `engine/lender.ts:55-63` | pass |
| Thresholds 500,000¢ / 0.6 / 1.2 / 200,000¢ | source-verified | `lender.ts#COVENANT_THRESHOLDS:69` | pass |
| `COVENANT_CHECK_DAY = 306` | source-verified | `lender.ts:77` | pass |
| `lienSaleGuard` returns `SALE_REQUIRES_LIEN_RELEASE` at 16 live call sites | source-verified | `lender.ts#lienSaleGuard:650`; grep of `src` | pass (count drift recorded in collateral entity) |
| `insuranceMaintained` derived from policy count | source-verified | `lender.ts#covenantInputsFromState:741-767` | pass (shallow, see F-12) |

## Full trace

- **Public tool/action + schema:** all sale tools (`sell_spot`, `settle_elevator`, `sell_product` variants, machinery/structures/leases/manure) plus `release_lien`, `pay_off_lien`.
- **Registration/availability:** sale tools spread once; guards are inside handlers, not duplicated registrations.
- **Handler:** `lender.ts#lienSaleGuard:650-680`, `#pledgedSaleAllowed:668`; covenant evaluation `lender.ts#covenantResults:319`, `#checkLenderCovenants:781`.
- **Engine mutation:** covenant breach markers, waiver fee posting, spread step-up, cure-by markers in `programsState.applications/funds`.
- **Scheduler/Night:** `covenantsNight` calls `checkLenderCovenants` + `rolloverOperatingLine` every night from day 306.
- **Persisted state/invariants:** breach/waiver/default markers; invariant hub checks defaulted loan membership.
- **Observation/alert:** `SALE_REQUIRES_LIEN_RELEASE → release_lien`, `COVENANT_* → get_lender_status` (`observe-alerts.ts:2015,2031-2056`).
- **Ledger/NAV:** waiver fee debits `professional_fees`, credits cash; scoring is lien-agnostic by design (`scoring.md`/`lat.md/scoring.md:11`).
- **Fix refs:** F-12 (shallow insurance test) — cross-entity; no operating-line-specific blocker.
