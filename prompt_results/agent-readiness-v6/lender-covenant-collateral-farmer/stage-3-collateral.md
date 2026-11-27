# Stage 3: Collateral — lender-covenant collateral farmer

## Stage verdict

Partially functional (source-verified; runtime not re-probed).

## Scope

`pledge_collateral`, `release_lien`, `request_credit collateralId=...`, `borrow_operating_line`; asset-derived value, pending pledges, headroom, duplicate pledges/releases, lien guards on every outlet and release recovery.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `finance-credit.ts#financeCreditToolEntries` pledge/release/request; `finance.ts` operating line | source-verified |
| Provider schema / fallback | `collateralId`, `loanId`, `amountCents`, `product` keys registered | source-verified |
| Dispatcher validation | `resolveCollateralValueCents` requires a real machine/structure/lot, else `UNKNOWN_COLLATERAL` (`finance-credit.ts:690-702`) | source-verified |
| Handler | `recordCollateralPledge` (`:720`), `recordLienRelease` (`:791`), pending pledge settled at disbursement (`finance.ts:709`) | source-verified |
| Engine mutation | Funds keyed by `collateralValueKey`; headroom from `pledgedCollateralHeadroomCents` and `pledgedCollateralValueCents` | source-verified |
| Scheduler / Night caller | `settleDueCreditDisbursements` converts a pending pledge into a recorded pledge once | source-verified |
| Persisted state / invariants | Pledge/release markers unique on applications; `lienSaleGuard` enforced across outlets | source-verified |
| Observation / alert | `COLLATERAL_PLEDGED` notice with id from `applications.length` | source-verified |
| Ledger / NAV / scoring | Pledged assets counted once in NAV; liened sale refusal is non-destructive | source-verified |

## Positive path

Pledging a real asset raises headroom; a disbursement settles the pending pledge once; liened assets cannot be sold through any guarded outlet until release.

## Negative / guard path

Duplicate pledge or release is refused; an unknown collateral id returns `UNKNOWN_COLLATERAL` without mutating state.

## Exact source citations

- `src/farmbench/tools/registry/finance-credit.ts:690-735`, `:791`
- `src/farmbench/engine/lender.ts#recordCollateralPledge`, `#recordLienRelease`, `#lienSaleGuard`, `#eligibleCollateralFromState`, `#borrowingBaseFromState`
- `src/farmbench/engine/finance.ts#settleDueCreditDisbursements`

## Evidence labels

**source-verified**; no runtime probe.

## Stage-specific findings

- **M-43-1 (Medium):** `eligibleCollateralFromState` (`lender.ts:158-161`) hardcodes `livestockWithIdCents:0` and `insuredGrowingCropCents:0`, so the borrowing base (and therefore credit headroom) never counts two advertised collateral classes.
- **M-43-2 (Medium):** the pledge notice id uses `NOTICE-PLEDGE-<year>-<day>-${applications.length}` (`finance-credit.ts:721`). Because `recordLienRelease` removes an application marker, a pledge→release→re-pledge on the same day reuses the id; notice dedupe by id can then hide the second event.
