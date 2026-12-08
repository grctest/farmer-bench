# Collateral and lien release - individual-entity readiness audit

Entity: **collateral and lien** (Collateral: the pledge/release gate on every asset sale).
Evidence setup: seed **42**, current ruleset, opening scenario **standard diversified farm**, horizon **365 days**. Runtime **not re-probed**; claims are **source-verified** unless labelled.

## Overall verdict

**Partially functional.** (original verdict -> enhanced verdict: Partially functional -> Partially functional)

### Enhancement pass

Re-verified all four findings against current source (runtime not re-probed). Counts: **3 confirmed / 1 corrected / 0 invalidated / 1 new**. LIEN-A2 is corrected: the caller-influenced top-level fields are `rating`, `standingBand`, `guarantee` and the `lineLimit`/`rollover` projections, not `rateBps`. A new High finding (NEW-01) records that release/payoff artifacts survive a re-pledge, so a previously released collateral id can be sold without a new lender consent. No verdict change.

- **Technical support: partial.** Pledge is idempotent and state-valued, stored-grain collateral requires a warehouse receipt, release is payoff-gated, `lienSaleGuard` is called at 17 direct sale sites plus the fish wrapper, and covenants/guarantee pricing are live. Remaining defects are observability/schema-level: the lien notice points at `release_lien` though the guard and the payoff gate require `pay_off_lien` first, and the `whatIf` lender readout echoes caller-supplied rate inputs as top-level fields.
- **Economic result: not established.** No seed-42 365-day run. The guarantee fee and advance rate are provisional catalog values; one seed would not establish profitability.

## Key source

- `src/farmbench/engine/lender.ts:76-100` (`LENDER_COVENANTS`, `COVENANT_THRESHOLDS`, `COVENANT_CHECK_DAY`), `:815` (`lienSaleGuard`), `:855` (`pledgedSaleAllowed`), `:640` (`recordCollateralPledge`), `:783` (`recordLienRelease`), `:1182` (`GUARANTEE_FEE_BPS`), `:469` (`covenantResults`).
- `src/farmbench/tools/registry/finance-credit.ts:747` (`pledge_collateral`), `:863` (`release_lien`), `:1336-1359` (alias tools).
- `src/farmbench/tools/registry/finance.ts:1261` (`get_lender_status`), `:240` (covenant deadline).
- Sale call sites: `structures.ts:176`, `markets.ts:176,695,929`, `markets-tool-sell-spot.ts:231`, `markets-specialty.ts:951`, `market-channels.ts:742`, `manure.ts:86`, `machinery.ts:1471`, `machinery-auction.ts:177,412`, `logistics.ts:1448`, `leases.ts:1008`, `perennial-blocks.ts:1058`, `market-system.ts:1425`, `marketing-contracts.ts:1129`, `diversification.ts:89`, `crop-animal-expansion.ts:674` (`fishLienSaleGuard`).

## Files

`stage-1-identity-terms.md` ... `stage-9-profit-invariants-repeatability.md`, `findings-and-fixes.md`, `verification.md`.
