# Stage 9 - Interaction with fields, herds, machines and staff

**Contract:** credit touches the ledger, collateral, liens and sale eligibility, not field or herd biology. There must be no hidden dependency on machine or labour capacity, pledging must not silently mutate crop inventory, and the sale gate must be enforced at every outlet.

## Verdict: Partial

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| No hidden machine/labour dependency | every credit tool in `finance.ts`/`finance-credit.ts` runs in `M/A/E` with no `available` predicate, no work order, no capacity check; `pledge_collateral` and `file_lender_package` mutate only `programsState`; `pay_off_lien`/fees use cash | source-verified |
| Pledging does not mutate inventory | `pledge_collateral` writes `collateral_pledge:<id>` and `collateral_value:<id>`; the lot's quantity/value are untouched (`finance-credit.ts` lines 846-879) | source-verified |
| Collateral does not re-mark NAV | `lat.md/scoring.md` documenting LC-16: pledged assets carry the same value in both NAV bases; `deriveCollateralFunds` is a funds seam, not a NAV input | committed-artifact + source-verified |
| Sale gate at grain outlets | `markets-tool-sell-spot.ts:233`, `markets.ts:208,764,1006`, `markets-specialty.ts:947`, `market-channels.ts:715,766,818,1010`, `logistics.ts:1484`, `market-system.ts:1561` | source-verified |
| Sale gate at asset outlets | `structures.ts:230`, `machinery.ts:1489`, `machinery-auction.ts:192,456`, `leases.ts:1059`, `manure.ts:90`, `perennial-blocks.ts:1182,1353`, `diversification.ts:88`, `marketing-contracts.ts:1187`, `animal-enterprises.ts:1559`, `crop-animal-expansion.ts:679` | source-verified |
| Sale gate at every outlet | `community.ts#donate` removes inventory with no lien check; several consumption paths (feed, dairy) are not guarded either | source-verified |
| Herds interact with credit | `eligibleCollateralFromState` counts `livestockWithIdCents`, but `resolveCollateralValueCents` has no herd branch, so a herd can never be pledged or lien-blocked; `sell_livestock` therefore never needs a lien check | source-verified |
| Machines interact with credit | machinery is pledgeable and sale-guarded, but is not part of `borrowingBaseFromState`; a pledged machine adds headroom only | source-verified |
| Staff | no lender action requires crew or owner hours | source-verified |

## Trace

- **Public tool/action and exact schema:** `pledge_collateral`, `release_lien`, `pay_off_lien`, `record_warehouse_receipt`, the sale tools listed above.
- **Registration and availability predicate:** unconditional credit entries; sale outlets have their own phase gates.
- **Handler:** `finance-credit.ts` pledge/release/payoff; sale handler call sites.
- **Engine mutation:** pledge markers/funds; sale handlers call `lienSaleGuard`/`lienSaleStatusForLot`.
- **Scheduler/Night caller:** none for the lender tools; the market Night fill consults the lien in `market-system.ts`.
- **Persisted state and invariants:** pledge/payoff/release markers on `programsState.applications`; inventory unchanged.
- **Observation/alert:** `lenderObservation.pledgedLots`, `payoffReadyIds`, `releasedLienIds`.
- **Ledger/NAV settlement:** payoff reduces `operating_loan` and cash; no inventory value moves at pledge.
- **Exact source symbol:** `src/farmbench/engine/lender.ts#resolveCollateralValueCents`, `#lienSaleStatusForLot`; `src/farmbench/tools/registry/community.ts#donate`.
- **Evidence class:** source-verified.

## Assessment

The lender is correctly decoupled from field, herd and crew mechanics: credit tools need no machines or hands, and pledging is a pure marker/funds write that leaves crop inventory and NAV untouched. The cross-entity defects are the collateral model's asymmetry (herds and land in the base but not pledgeable; machines pledgeable but not in the base) and one verified outlet that moves pledged inventory without the lien gate. The per-call-site guard pattern means the "every outlet" claim is only as good as each call site; donation is the concrete counter-example.

## Findings

- LEND-04 (donation bypass), LEND-17 (collateral asymmetry).
