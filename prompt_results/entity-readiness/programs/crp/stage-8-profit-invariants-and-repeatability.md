# Stage 8 — Profit, invariants and repeatability

Reconcile a fixed-seed year for `crp` through fees, compliance and the payment received, repeat a second season to prove eligibility and payment history persist, and report technical support and economics separately.

## Seed / ruleset / scenario / horizon

- Seed `3`; ruleset `standard`; default opening from `buildStartingState` (only `home_place_40` leased, non-eligible; cash 10,000,000¢); 365-day year, repeated as year 0 → year 1 over 730 days.
- Not re-probed at runtime: everything below is **source-derived arithmetic**, not a verified run.

## Source-derived year reconciliation (compliant agent)

1. Acquire the only eligible parcel: win `auction_crp_ready_sale` (opens day 120, closes day 135). Bid at the catalog reserve **6,300,000¢** for `crp_ready_strip_35` (35 ac). Cash 10,000,000¢ → **3,700,000¢**; parcel and a field are created by `bid_on_land_auction` (`fields: [...state.fields, field]`).
2. File a current-year acreage report before day 137 via `file_acreage_report` (no fee). Required by `enroll_crp`'s `timelyAcreageReport` check.
3. `enroll_crp { parcelId: 'crp_ready_strip_35' }` — no fee, no cash; appends `crp:crp_ready_strip_35`. `enroll_crp` returns `annualPaymentCents = crpAnnualPaymentCents(35) = 35 × 26,750 = 936,250¢` and `nextPaymentDay = 275`.
4. Night on day 200 (legacy alias; see CR-09) — `crpRentalNight` posts `debit cash 936,250 / credit gov_payments 936,250` with `onceKey crp_paid:0:crp_ready_strip_35`, sets `funds['crp_paid:0'] = 1`. Cash → **4,636,250¢**.
5. No CRP enrolment fee and no compliance cost for a conforming year. NAV: land moves into `landMarketValueCents` at the parcel's `marketValueCents` (asset-for-asset, not a P&L gain); the 936,250¢ rental is real cash. The parcel's annual CRP yield is 936,250 / 6,300,000 = **14.9 % of purchase price**.

**Economic result (source-derived only):** in isolation the CRP contract is clearly cash-positive after the land purchase and is roughly break-even-on-land on the first year's rental; over the published mid-band 13-year term the illustrative gross rental is 13 × 936,250 = **12,171,250¢** against a 6,300,000¢ land cost. The **opportunity cost** of the 35 acres against cash-crop returns in this simulation is *not* established source-only, and no fixed-seed run was executed, so no profitability claim is made.

## Repeatability (second season)

- `programsState.applications` keeps `crp:crp_ready_strip_35` across the year boundary; nothing expires it. `crpPaidKey(yearIndex)` is per year, so year 1 (`crp_paid:1`) is unset and `crpRentalNight` pays again on the same day. The invariant validator accepts the repeated key (unique application strings; finite non-negative fund values).
- `get_programs` republishes the enrolled CRP block each year.
- No matching test/artifact proves the year boundary; this is a **source-derived** repeatability claim only.

## Invariants

| Invariant | Status | Evidence class |
|---|---|---|
| `assertProgramsState`: unique non-empty application keys, `crp:` needs a parcel segment, finite non-negative funds | passes for the CRP path | source-verified |
| Ledger balance (`postLedgerEntry` debits == credits) | CRP posting is balanced (cash/gov_payments) | source-verified |
| `onceKey` idempotency (`crp_paid:<year>:<parcel>`) | re-posting returns the same ledger | source-verified |
| Once-per-year marker | `crp_paid:<year>` short-circuits the sweep | source-verified |
| No invariant tying `crp:<parcel>` to a held parcel or a contract term | absent | source-verified |
| `crp_paid:<year>` is farm-global for `crpConservationConflict` | once any CRP rental posts, `crpConservationConflict` rejects *any* unrelated field-year conservation claim for that year, and the marker persists after a parcel sale | source-verified |

## Technical support vs economics

- **Technical support**: partially functional — the compliant path is complete and settles correctly once, and it is re-runnable; but the gates that should protect the program (day-30 enrolment / signup window, parcel-tied acreage report, snapshot breach, commitment term) are missing or dead.
- **Economics**: not established — positive in isolation on source arithmetic, but opportunity cost and second-season behaviour were not runtime-probed.

## Stage verdict

**Partially functional.** Invariants hold for the happy path; a second season is supported by per-year markers. The economics are plausible in isolation but not runtime-verified, and the farm-global `crp_paid` marker over-blocks unrelated conservation claims.
