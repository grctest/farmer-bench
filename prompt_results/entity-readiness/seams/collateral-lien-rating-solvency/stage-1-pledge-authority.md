# Stage 1 - Pledge authority

`pledgedCollateralValueCents` values only real pledged assets from persisted state;
a caller-supplied collateral value is ignored.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Pledge tool | `pledge_collateral` (finance, `M/A/E`, order 21.8) | source-verified `src/farmbench/tools/registry/finance-credit.ts:778-884` |
| Value authority | `resolveCollateralValueCents(state, collateralId)` | source-verified `src/farmbench/engine/lender.ts:710-746` |
| Real asset only | machine, structure or receipted inventory lot; else `null` | source-verified `lender.ts:710-746`, `finance-credit.ts:822-838` |
| Caller value | `collateralValueCents` ignored and echoed | source-verified `finance-credit.ts:784-800`, `:876-882` |
| Pledge record | `collateral_pledge:<id>` marker plus `collateral_value:<id>` fund | source-verified `lender.ts:633-679`, `finance-credit.ts:850-862` |
| Pledged value read | sums funds for pledged, unreleased ids | source-verified `src/farmbench/engine/credit.ts:835-862` |
| Headroom | 60% advance rate | source-verified `credit.ts:830-833`, `:865-884` |
| Rebuild | `deriveCollateralFunds` recomputes values from live pledged assets | source-verified `lender.ts:780-796` |
| Pending pledge | scheduled at credit request, recorded at disbursement | source-verified `finance-credit.ts:489-500`, `src/farmbench/engine/finance.ts:820-880` |
| Observation | `get_lender_status` reports pledged and headroom | source-verified `src/farmbench/tools/registry/finance.ts:1330-1360` |

## Trace

`pledge_collateral` -> validates the id resolves to a real asset
(`finance-credit.ts:805-838`) -> records the pledge marker and value
(`:850-862`) -> the borrowing-base readers sum the fund (`credit.ts:835-862`)
-> `borrow_operating_line` adds the 60% headroom to the draw ceiling
(`finance.ts:281-289`).

## Gates

- Exposed: **pass**.
- Reachable: **pass** - a real asset plus an id.
- Executed: **pass** - marker written once (idempotent `alreadyPledged`).
- Effective: **pass** - caller value ignored; stored grain needs a warehouse receipt
  (`finance-credit.ts:808-821`).
- Observable: **pass** - headroom and pledged ids in status.
- Durable: **pass** - markers persist in `programsState`.
