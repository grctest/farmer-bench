# Stage 7 - Settlement, NAV and failure modes

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## Settlement after release

At a guarded outlet (`sell_spot`, `settle_elevator`, `sell_direct`, ...), `sellSpotLot`
consumes the lot quantity once, credits `crop_sales` once and posts cash once; the lot leaves
inventory once. The pledge marker remains but resolves to no value. NAV counts the inventory
(or cash after sale) once; a pledge does not change inventory NAV (LC-16), and
`futuresMarginAssetCents`-style par accounting is not involved here.

## NAV

`computeNav`/`computeDetailedNav` count inventory at recorded value, cash and receivables at
par, and liabilities in obligations. The release does not add a second asset: `collateral_value`
funds only affect operating-line headroom, not NAV. `assertNavBreakdownReconciles` keeps the
parts equal to the whole.

## Failure modes

| Failure | Behaviour | Specific | Non-destructive |
| --- | --- | --- | --- |
| Insufficient cash at payoff | `INSUFFICIENT_FUNDS` with `requiredCents`, `borrow_operating_line` | Yes | Yes |
| Ineligible lot (no receipt) | `INELIGIBLE_COLLATERAL` with `record_warehouse_receipt` | Yes | Yes |
| Duplicate pledge | idempotent with `alreadyPledged` | Yes | Yes |
| Blocked sale | `SALE_REQUIRES_LIEN_RELEASE` with enabling tool at guarded outlets | Yes | Yes |
| Duplicate settlement | lot consumed once; once-key/fee guards | Yes | Yes |
| Bypass sale | succeeds unguarded (WR-06) | - | No |
| Product-key miss | honey lot pledge not seen (WR-07) | - | No |

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Single settlement | `markets.ts#sellSpotLot` | source-verified |
| NAV parity | `scoring.ts#computeNav`; `#assertNavBreakdownReconciles` | source-verified |
| Bypasses | `sellSpotLot` callers without guard | source-verified |

## Verdict

Partially functional: settlement and NAV are sound; the guard and observation gaps remain.
