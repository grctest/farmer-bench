# 05 — Covenant check

## What the docs promise

`lat.md/finance.md#Lender covenants and collateral`: `LENDER_COVENANTS` and `COVENANT_THRESHOLDS` define the tests, `checkLenderCovenants` evaluates them, `COVENANT_CHECK_DAY` = 306 re-checks them, and a breach gets a `CURE_WINDOW_DAYS` (7) cure window.

## Live implementation

`src/farmbench/engine/lender.ts`:

- `covenantResults(inputs)` (`:509`) evaluates the seven covenants with the published thresholds (500,000 c working capital, 0.6 debt/NAV, 1.2 current ratio, 200,000 c capex cap).
- `covenantInputsFromState(state, navCents)` (`:1116`) derives working capital, total debt (operating line + term loans + accrued interest), current assets/liabilities from the ledger, capex, and the two marker-driven inputs (`no_new_debt`, `no_collateral_sale_without_consent`), plus `insuranceMaintained`.
- `checkLenderCovenants(state, clock, navCents)` (`:1177`):
  - before day 306 it only evaluates at `OPERATING_LINE_DUE_DAY` (275), recording breach markers without pricing;
  - from day 306 it re-evaluates every night, prices new breaches via `covenantRemedy`, and defaults the line once the clock passes the persisted cure day.

## Live caller chain

`covenantsNight` (`src/farmbench/engine/finance/lending-night.ts:196`) → `checkLenderCovenants` (`:233`) → `finance-system.ts:190` (Night composer). The gate `hasLenderExposure` (debt > 0 or a filed lender document) prevents a zero-debt unfiled farm from accruing fees. `get_lender_status` also evaluates the same `covenantResults` live so an agent sees the current breach state at any time.

## What the probe observed

- On the seed-1 state after a pledge, day-1 `covenantResults` found `insurance_maintained` breached (no crop-insurance policy) — this is expected on an uninsured farm.
- Calling `checkLenderCovenants` with the clock at day 306 produced the waiver-fee posting and a `lender_cure_by:0:313` marker.
- Calling again at day 307 produced no extra fee.
- Calling at day 314 posted the default marker and `COVENANT_DEFAULT` notice with no cash movement.

## Gaps recorded

- `COVENANT_COLLATERAL_SALE_MARKER` is never written by any production path (source-verified: the only string occurrence is its declaration in `covenant-markers.ts:31`). On the hard-blocked sales paths a pledged asset cannot be sold at all, so the covenant can only be exercised by a unit test that sets the marker directly (`tests/unit/engine/p1-lien-covenants.test.ts:100`). See F3.
- Pricing waits until day 306 (by design), so a breach arising earlier is only *reported* by `get_lender_status`, not charged, until the fixed review day.
