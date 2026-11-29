# Findings and fixes — warehouse receipt

Severity: Critical = core-loop blocker/state corruption/mint/harness crash; High = advertised capability dead/materially misleading/exploitable; Medium = partial mechanic/hidden state/material friction; Low = localized schema/doc drift.

Verdict: **Partially functional** (receipt-specific instrument not simulated; economics not evidenced). All findings re-derived 2026-11-28.

| ID | Severity | Class | Status | Summary |
|---|---|---|---|---|
| WR-01 | High | source-verified | open | `grainWithReceiptsCents` is total inventory, with no receipt record |
| WR-02 | High | source-verified | open | Pledge resolver admits any lot/machine/structure with positive value |
| WR-03 | Medium | source-verified | open | Guard omits enablingTool; spot sale falls back to crop key |
| WR-04 | Low | source-verified | open | No receipt-specific observation/alerts view |

## Finding detail

### WR-01 — `grainWithReceiptsCents` is total inventory with no receipt record
`engine/lender.ts#eligibleCollateralFromState:143-163` sets `grainWithReceiptsCents = max(0, accountBalanceCents(state.ledger,'inventory'))`. No warehouse-receipt record exists in the engine (grep `warehouse.?receipt`); the only "receipt" is an elevator settlement receipt keyed by lot/crop (`elevator.ts:1108`), which is not a pledge-time eligibility artifact. A caller-declared value or invented receipt id cannot be rejected because no receipt value is consulted. **source-verified.**
- Exact fix: add a state-bound receipt record keyed by stored lot id with a published value; derive `grainWithReceiptsCents` from receipted lots only and reject a caller-declared value.
- Positive regression: only lots with a live receipt expand the borrowing base; the published advance rate applies once.
- Negative regression: un-receipted inventory and an invented receipt id leave the base unchanged.

### WR-02 — Pledge resolver admits any positive-value asset
`finance-credit.ts#pledge_collateral:698-712` accepts any id resolving via `lender.ts#resolveCollateralValueCents:572-590` (machine, structure or lot with positive `resaleValueCents`/`valueCents`). No receipt check is applied to lot collateral, so the prompt's "pledge a real lot with a live receipt" is not enforced. **source-verified.**
- Exact fix: in `pledge_collateral`, require a live receipt marker for lot ids (reuse the WR-01 record) and return `INELIGIBLE_COLLATERAL` with an enabling tool otherwise.
- Positive regression: a receipted lot pledges once and discloses its state-derived value.
- Negative regression: an un-receipted lot or an invented id returns a specific code and posts nothing.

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

## Now-fixed / resolved items (verified against current source)
None. This pack was absent from the prior deliverables; all findings are newly derived from current source. Generic pledge idempotency, payoff-gated release, single settlement and NAV inventory treatment are verified present, not findings.

## Verified present (no finding)
`COLLATERAL_PLEDGE_PREFIX` and idempotent `recordCollateralPledge`, `LIEN_PAYOFF_PREFIX` gating `recordLienRelease`, 17 lien-guarded sale call sites, single ledger posting, `computeNav` inventory bucket once, and specific non-destructive rejection codes — all **source-verified**.
