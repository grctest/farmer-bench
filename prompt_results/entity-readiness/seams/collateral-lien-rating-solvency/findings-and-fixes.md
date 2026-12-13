# Findings and fixes

Seed 42, current ruleset, "standard diversified farm", 365-day horizon.
Evidence is source-only; runtime behaviour is not re-probed.
Counts: Critical 0 - High 1 - Medium 2 - Low 1.

---

## F1 (High) - Pledged grain can leave the farm without a lien release through `deliver_to_coop` and `donate`

- Evidence: **source-verified**.
- Location: `src/farmbench/tools/registry/community.ts:505-800`
  (`deliver_to_coop`, lot consumed at `:726-741`), `:1380-1520`
  (`donate`, lot decremented at `:1475-1493`). Guard:
  `src/farmbench/engine/lender.ts:846-873`.
- Why it matters: the seam's stage gate says every asset sale outlet calls the
  same guard. `deliver_to_coop` pays cash for a grain lot through `sellSpotLot`
  and `donate` transfers the lot, and neither handler (nor
  `sharedOutletLotBlock`/`neighbourSaleBlock`) checks `lienSaleGuard`. A lot
  pledged as collateral can therefore be converted to cash or given away while
  the lender's pledge marker stays on a lot that no longer exists. Secondary
  manifestation: a *pending* pledge (`collateral_pledge_pending:`) is converted
  to a real pledge at disbursement (`src/farmbench/engine/finance.ts:820-880`)
  without checking that the collateral still exists, so disposing of the lot
  first yields a disbursed loan whose pledge points at nothing.
- Exact fix: call `lienSaleGuard(state.programsState?.applications ?? [], lot.id)`
  in `deliver_to_coop` and `donate` before consuming the lot, returning
  `SALE_REQUIRES_LIEN_RELEASE` with the guard's enabling tool; and in
  `settleDueCreditDisbursements` re-resolve the pending collateral and refuse
  (or release) the pledge when the asset is gone.
- Positive regression: pledge a grain lot, then `deliver_to_coop` or `donate`
  it -> refused with `SALE_REQUIRES_LIEN_RELEASE` and `release_lien`/`pay_off_lien`.
- Negative regression: after `pay_off_lien` + `release_lien` the same delivery
  succeeds and the pledge marker is gone.

---

## F2 (Medium) - Operating-line draws ignore the credit rating

- Evidence: **source-verified**.
- Location: `src/farmbench/engine/finance.ts:273-311` (`borrowOperatingLine`),
  `src/farmbench/tools/registry/finance.ts:363-470` (draw handler),
  `src/farmbench/engine/lender.ts:417-425` (persisted limit).
- Why it matters: a default rating event is supposed to reduce borrowing
  capacity. `request_credit` honours the rating (`creditProductAvailable`,
  `credit.ts:651-680`), but the operating-line draw checks only the persisted
  package limit, the operating-line ceiling and collateral headroom; the rating
  is read only to decide whether `consent: true` is granted. A C- or D-rated
  farm can still draw to the full line (with a covenant marker but no refusal).
- Exact fix: read `creditRatingFromApplications(state.programsState?.applications ?? [])`
  in `borrowOperatingLine` (or pass the band into `operatingLineLimit`) and
  scale the allowed ceiling/spread by `LENDER_BAND_TERMS`; refuse D-rated draws
  with a specific code and enabling tool in the handler too.
- Positive regression: B-rated farm draws within its limit.
- Negative regression: after a `defaulted_loan` event to C/D, a draw beyond the
  reduced ceiling is refused with a specific code and `enablingTool`.

---

## F3 (Medium) - `lenderStandingBand` gives C and D the same terms as A/B

- Evidence: **source-verified**.
- Location: `src/farmbench/engine/lender.ts:1264-1276`, `:361-371`.
- Why it matters: the band sizes the operating line through `operatingLineLimit`
  (`lender.ts:379-404`), but only breaches and package completeness move it:
  rating C or D still yields `STABLE`, and `LENDER_BAND_TERMS` gives
  STRONG/STABLE/WATCH identical `{limitPct: 1, spreadPts: 0}`. A severe
  downgrade therefore has no term effect at all.
- Exact fix: map C to `WATCH`/`RESTRICTED` and D to `RESTRICTED`, and give the
  band table distinct terms (e.g. WATCH a spread, RESTRICTED a lower limit);
  remove any coercion that hides D in the status readout.
- Positive regression: A-rated farm keeps STRONG terms.
- Negative regression: D-rated farm gets the RESTRICTED limit and spread.

---

## F4 (Low) - `applyOverdraftDistress` duplicates the rating authority inline

- Evidence: **source-verified**.
- Location: `src/farmbench/engine/credit.ts:624-631` versus
  `applyCreditRatingEvent` at `:511-532`.
- Why it matters: the distress path rebuilds the `credit_rating:` marker itself
  instead of calling `applyCreditRatingEvent`, so a change to the rating policy
  can drift between the two writers.
- Exact fix: replace the inline marker construction with
  `applyCreditRatingEvent(next, 'overdraft')` and then append the fee marker.
- Positive regression: the marker after distress equals
  `applyCreditRatingEvent(state, 'overdraft')`'s marker.
- Negative regression: the fee marker is still appended exactly once per year.

---

## Summary

| id | severity | disposition |
|---|---|---|
| F1 | High | new in this run: unguarded lot-disposal outlets |
| F2 | Medium | confirmed: operating-line draw ignores rating |
| F3 | Medium | confirmed: band treats C/D as A/B |
| F4 | Low | confirmed: inline rating write |

All findings are source-verified; none is runtime-probed. No source, test,
catalog, configuration or `lat.md/` file was modified.
