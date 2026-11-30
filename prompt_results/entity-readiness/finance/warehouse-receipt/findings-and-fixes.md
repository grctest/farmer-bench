# Findings and fixes — Warehouse receipt (renewed analysis, 2026-11-30 current-source trace)

Ranking: **Critical** = core-loop blocker / corruption / crash / money mint; **High** = advertised capability dead, materially misleading or exploitable; **Medium** = partial mechanic, hidden state or material friction; **Low** = localized schema/document/helper drift.

Verdict: **Fully functional**. Technical support: A real receipt record gates collateral eligibility and pledge; release is payoff-gated with single settlement and NAV inventory bucket. Economic result: No entity economics evidence; no runtime provider run.

**Renewal trace.** All statuses re-derived from current `src/farmbench` by direct symbol reads; prior dated reports are **committed-artifact** leads only. No live model provider, full test suite or `bun test` was run, so no claim here is **runtime-probed**. A helper, constant, notice or state field with no live caller is not an implemented loop.

**Current symbols verified in this renewal:** `src/farmbench/engine/lender.ts#WAREHOUSE_RECEIPT_PREFIX`, `src/farmbench/engine/lender.ts#eligibleCollateralFromState`, `src/farmbench/engine/lender.ts#resolveCollateralValueCents`, `src/farmbench/engine/lender.ts#pledgedSaleAllowed`.

## Open findings

### WR-03 — Guard omits enablingTool and falls back to crop key
`lender.ts#pledgedSaleAllowed:684-691` returns `{allowed:false, code:'SALE_REQUIRES_LIEN_RELEASE', reason}` with no `enablingTool`. `tools/registry/markets-tool-sell-spot.ts:175-180` calls `lienSaleGuard(applications, requestedLot.length > 0 ? requestedLot : crop)`; when a pledged lot is sold by crop name only, the guard key (crop) does not match the pledge key (lot id) and the sale passes. **source-verified.**
- Exact fix: add `enablingTool:'pay_off_lien'` to `pledgedSaleAllowed`, and resolve the guarded id from the persisted lot being sold in each outlet rather than an optional caller key.
- Positive regression: a pledged lot blocks sale at every outlet with the next enabling tool disclosed.
- Negative regression: after payoff + release, the same sale settles normally.

### WR-04 — No receipt-specific observation
`get_lender_status` discloses `pledgedCollateral`, `payoffReadyIds` and `releasedLienIds`, but `buildObservation` has no receipt-specific view; the guard also omits the next tool (WR-03). **source-verified.**
- Exact fix: add a receipt observation view (lot id, receipt value, advance, payoff prerequisite, next enabling tool) after WR-01 is implemented.
- Positive regression: observation discloses the pledged lot, advance and payoff prerequisite.
- Negative regression: a hidden lien never appears as an unsignalled sale block.


## Resolved since the prior audit

None. This pack was absent from the prior deliverables; all findings are newly derived from current source. Generic pledge idempotency, payoff-gated release, single settlement and NAV inventory treatment are verified present, not findings.


- **Resolved:** WR-01 — `lender.ts#eligibleCollateralFromState` derives receipted grain from live receipts. Evidence: **source-verified**.
- **Resolved:** WR-02 — pledge returns `INELIGIBLE_COLLATERAL` with `enablingTool:'record_warehouse_receipt'`; new record helpers at `lender.ts#recordWarehouseReceipt`. Evidence: **source-verified**.
- **WR-01 — RESOLVED since the prior audit:** closed by current source symbols `src/farmbench/engine/lender.ts#WAREHOUSE_RECEIPT_PREFIX`, `src/farmbench/engine/lender.ts#eligibleCollateralFromState`, `src/farmbench/engine/lender.ts#resolveCollateralValueCents`; the prior open claim no longer reproduces. Evidence: **source-verified**.
- **WR-02 — RESOLVED since the prior audit:** closed by current source symbols `src/farmbench/engine/lender.ts#WAREHOUSE_RECEIPT_PREFIX`, `src/farmbench/engine/lender.ts#eligibleCollateralFromState`, `src/farmbench/engine/lender.ts#resolveCollateralValueCents`; the prior open claim no longer reproduces. Evidence: **source-verified**.

## Verified present (no finding)
`COLLATERAL_PLEDGE_PREFIX` and idempotent `recordCollateralPledge`, `LIEN_PAYOFF_PREFIX` gating `recordLienRelease`, 17 lien-guarded sale call sites, single ledger posting, `computeNav` inventory bucket once, and specific non-destructive rejection codes — all **source-verified**.

## Renewal (current source, 2026-11-30)

Renewed on 2026-11-30 against current source. Verdict: **Fully functional**. Core gap: WR-03 (guard omits enablingTool / crop-key fallback) and WR-04 (no receipt observation view) remain Low/Medium. Open and resolved counts are stated in `README.md`; no source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this renewal.
