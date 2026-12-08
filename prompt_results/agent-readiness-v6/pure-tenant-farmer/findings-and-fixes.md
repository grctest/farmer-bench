# Findings and fixes: pure tenant farmer

Fixed setup for every regression scenario: seed 42, `realism_v1`, standard diversified farm opening, 365-day horizon. Runtime: **not re-probed**.

## T-01 (Medium, source-verified)

- **File/symbol:** `src/farmbench/engine/scoring.ts#contractedLeaseRentCents` (`scoring.ts:1240-1263`) and `#outstandingObligationsCents` (`scoring.ts:1274-1304`).
- **Why:** flex and crop-share installments are explicitly skipped (`scoring.ts:1243-1249`), and the scheduled-item loop adds only `contractor_booking` (`scoring.ts:1287-1295`). A pending `crop_share_settlement` (kind included in the payable wall at `obligations-night.ts:56`) is therefore a visible payable but not a NAV liability. Tenant NAV is overstated until the Night settlement posts.
- **Re-verified:** `scoring.ts:1243-1249` skips flex/crop-share; `scoring.ts:1287-1295` counts only `contractor_booking`; `obligations-night.ts:52-57` includes `CROP_SHARE_KIND` in the payable wall (source-verified).
- **Exact fix:** in `contractedLeaseRentCents`, for flex/crop-share agreements add the unpaid scheduled settlement amounts (`state.scheduled` items of `CROP_SHARE_KIND` whose `productId === agreement.leaseId`), or add `CROP_SHARE_KIND` to the scheduled loop in `outstandingObligationsCents` and remove the double-count risk by excluding it from the payable-only set. Keep one owner for the amount.
- **Improved fix:** do not use `item.amountCents` as the NAV liability - it is gross revenue (crop-share) or the annual rent (flex), the same over/understatement as T-02. Reuse one settlement reader (see T-02) so the payable wall and NAV price the item identically; then `outstandingObligationsCents` can add that reader's result for `CROP_SHARE_KIND` and `state.obligations` must not also carry the same amount (the Night posts the unpaid remainder to a payable).
- **Positive regression:** lease a flex parcel, schedule `settle_crop_share`, assert NAV drops by the scheduled payable before the Night settlement; after settlement NAV moves by the actual posted rent exactly once.
- **Negative regression:** a fixed lease must not be counted twice (installment liability plus scheduled); a settled crop-share item must not remain in NAV.

## T-02 (Medium, source-verified)

- **File/symbol:** `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` (`obligations-night.ts:111-121`) with `src/farmbench/tools/registry/leases.ts#settle_crop_share` (`leases.ts:1581`, `leases.ts:1714`).
- **Why:** for crop-share the scheduled `amountCents` is gross `revenueCents`, while the landlord debit is only the 50% share (`lease-engine.ts:1340-1344`); for flex it is the base annual rent, while the settlement is `max(landlordCents, annualRent)` (`lease-engine.ts:1223-1226`). The payable wall therefore overstates crop-share rent and can understate flex rent.
- **Re-verified:** `leases.ts:1714` stores gross `revenueCents`; `lease-engine.ts:1340-1344` debits only the 50% landlord share; `leases.ts:1581` stores `annualRentCents` for flex while `lease-engine.ts:1223-1226` settles `max(landlordCents, annualRent)` (source-verified).
- **Exact fix:** persist the engine-computed payable (`cropShareSettlementCents(...).landlordCents` at scheduling time, or recompute from the persisted `cropshare_<id>_*` fund entries) and have `upcomingObligationItems` read that value rather than `item.amountCents`.
- **Improved fix:** the proposed fund-entry recomputation works for flex (the funds hold `revenueCents`, `triggerCents`, `bonusSharePct`, `yearIndex`) but **not** for crop-share - scheduling stores only `cropshare_<id>_sharePct` (`leases.ts:1726`), and the landlord debit is computed from the sale price at settlement (`lease-engine.ts:1299-1344`). For crop-share either store the expected settlement (share of `item.quantity * cropShareLotPriceCents` at read time) or label the wall value as gross with a separate `landlordShareCents`; for flex call the same `leaseStructureSettlement` helper with the stored inputs that the Night path uses (`lease-engine.ts:1204-1226`) instead of re-deriving the formula. This keeps one authority for both the wall and the ledger debit.
- **Positive regression:** schedule a crop-share settlement and assert the payable wall equals 50% of realized revenue; schedule a flex settlement with revenue above trigger and assert the wall equals the flex settlement.
- **Negative regression:** the payable wall must not show a value larger than the eventual ledger rent debit for the same scheduled item.

## T-03 (Low, source-verified)

- **File/symbol:** `src/farmbench/engine/finance/obligations-night.ts#PAYABLE_SCHEDULED_KINDS` (`obligations-night.ts:52-57`).
- **Why:** the prompt's "still open F20-01" note says `crop_share_settlement` is omitted from the payable wall, but current source includes `CROP_SHARE_KIND` (which equals `CROP_SHARE_SETTLEMENT_KIND`, `lease-engine.ts:1097`). The finding **does not reproduce**.
- **Re-verified:** `obligations-night.ts:52-57` contains `CROP_SHARE_KIND`; `lease-engine.ts:1097` defines it as `CROP_SHARE_SETTLEMENT_KIND` (source-verified - F20-01 does not reproduce).
- **Exact fix:** none in code; mark F20-01 resolved and keep the regression that a scheduled crop-share item appears in `upcomingObligationItems`.
- **Positive regression:** scheduled crop-share item appears in the payable wall.
- **Negative regression:** no duplicate wall entry for the same scheduled id.

## T-04 (Low, source-verified)

- **File/symbol:** design map references (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md`).
- **Why:** these documents do not exist under `lat.md/` (glob returned no files), so the prompt's implementation map is partly stale.
- **Re-verified:** a `lat.md/*.md` listing contains none of `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` or `navigation.md` (source-verified: repository contents).
- **Exact fix:** update the prompt/implementation map to the current `lat.md/` files (e.g. `agent-memory.md`, `tool-catalog.md`, `tool-plumbing.md`), or restore the named docs.
- **Positive regression:** every doc named in the prompt resolves.
- **Negative regression:** a missing doc is reported rather than silently ignored.

## NEW-01 (High, source-verified, enhancement pass)

- **File/symbol:** `src/farmbench/tools/registry/leases.ts#create_lease` (`:439-447`, no ledger posting),
  `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight` (`:343-420`, posts only when
  `clock.day === 1 || clock.day === 215`), `src/farmbench/engine/lease-engine.ts#LEASE_INSTALLMENT_DAYS`
  (`:41`), and the same shared path for `lease_pasture` (`leases.ts:585`), auction leases
  (`land-auctions.ts:450`) and `settle_negotiated_lease` (`leases.ts:1355`).
- **Why:** a lease's rent schedule is purely calendar-based, but nothing is posted when the lease is
  created. Any lease signed after day 1 has already missed the day-1 installment (or, signed after
  day 215, both installments) for that crop year, yet the tenant keeps possession, the field and its
  production. `leaseRentNight` only fires on the exact installment days, so the skipped rent is
  never collected, and `contractedLeaseRentCents` treats passed days as paid (`scoring.ts:1250-1253`),
  so NAV agrees with the undercharge. On a 365-day tenant run every newly acquired lease is
  half-rent (sign on day 2) or rent-free (sign after day 215) for the season - economically
  exploitable and inconsistent with the stated annual-rent terms.
- **Exact fix:** when a lease is created (or settled from an auction), either (a) reject creation
  outside an acquisition window that starts at the term start (`LEASE_TERM_START_DAY`), or (b) post
  the elapsed share of the current term's rent immediately (or defer the term start to the next
  installment day) so the tenant never holds land for a period that is both past an installment and
  unpaid. Extend `leaseRentNight`/`contractedLeaseRentCents` to read the agreement's term start
  rather than assuming day 1.
- **Positive regression:** create a lease on day 100; assert the year's remaining rent liability is one half installment (not two) and that either a prorated/elapsed posting occurred at signing or the lease term starts at day 215. Create one on day 250; assert it cannot be rent-free for the rest of the year.
- **Negative regression:** the opening lease and a lease created on day 1 still post exactly two installments, and no lease posts the same installment twice on a retry.

---

## Enhancement pass summary

| Finding | Disposition | Notes |
|---------|-------------|-------|
| T-01 | Confirmed | `scoring.ts:1243-1249`, `:1287-1295`; fix improved to reuse the T-02 settlement reader rather than gross `amountCents`. |
| T-02 | Confirmed | `leases.ts:1581`, `:1714`, `:1726`; `lease-engine.ts:1223-1226`, `:1340-1344`. Fix needs improvement: crop-share stores no settlement basis in funds. |
| T-03 | Confirmed | `obligations-night.ts:52-57`, `lease-engine.ts:1097` - F20-01 does not reproduce. |
| T-04 | Confirmed | The four named `lat.md` docs are absent from the repository. |
| NEW-01 | New | Mid-year lease acquisition skips passed rent installments (High). |

Counts: 4 confirmed, 0 corrected, 0 invalidated, 1 new. Enhanced totals: High 1, Medium 2, Low 2,
Critical 0. No runtime was re-probed; all claims above are source-verified.
