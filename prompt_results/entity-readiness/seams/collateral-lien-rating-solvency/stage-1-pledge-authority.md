# Stage 1: Pledge authority

Verdict: **Pass** · Evidence class: **source-verified** (no runtime probe)

Claim under test: `pledgedCollateralValueCents` values only real pledged assets from state, never a caller value.

## Evidence matrix

| Gate | Result | Evidence (exact symbol / line) |
|---|---|---|
| Exposed | Pass | `pledge_collateral` (`tools/registry/finance-credit.ts:781`), `release_lien` (`:898`), `pay_off_lien` (`:998`), `record_warehouse_receipt` (`:1362`); all spread via `financeCreditToolEntries` → `financeToolEntries` → `TOOL_REGISTRY`. |
| Reachable | Pass | A real machine/structure id or a stored lot with a live warehouse receipt is required; `resolveCollateralValueCents` (`engine/lender.ts#resolveCollateralValueCents:706`). |
| Executed | Pass | `recordCollateralPledge` (`lender.ts:637`) appends one `collateral_pledge:<id>` marker, idempotent; `deriveCollateralFunds` (`:773`) rebuilds `collateral_value:<id>` from live assets. |
| Effective | Pass | `resolveCollateralValueCents` returns `null` unless the id is a real machine, structure or lot; a stored lot additionally needs `hasWarehouseReceipt` (`:730`) and a passing outlet decision (`:735`). Ineligible/contaminated/caller-supplied values cannot enter. |
| Observable / recoverable | Pass | `pledge_collateral` reports `collateralId`, `collateralValueSource: 'asset'`, `borrowingHeadroomCents`, and echoes caller value keys in `ignoredArgs` (`finance-credit.ts:800-807`, `:881-889`). |
| Settled / durable | Pass | Pledge and value live on persisted `programsState.applications` / `funds`; `deriveCollateralFunds` strips stale `collateral_value:` keys on every read path (`:779-789`), so a removed asset cannot keep a value. |
| Repeatable / economical | Pass | Released ids are skipped by `deriveCollateralFunds` (`:786`) and by `pledgedCollateralValueCents` via `CREDIT_LIEN_RELEASE_PREFIX` (`credit.ts#pledgedCollateralValueCents:962-989`); the two prefixes are the same `lien_release:` string (`lender.ts:576`, `credit.ts:577`). |

## Complete trace

- **Public tool / handler:** `pledge_collateral` (`finance-credit.ts:781-892`). It reads `collateralId`, collects `collateralValueCents`/`collateral_value_cents` into `ignoredArgs` (`:800-807`), requires `hasWarehouseReceipt` for a stored lot (`:811-828`), and derives the value with `resolveCollateralValueCents` (`:830-845`).
- **Mutation:** `funds = { ...deriveCollateralFunds(state), [collateralValueKey(id)]: collateralValueCents, credit_request_seq }` (`:849-853`) and `recordCollateralPledge(applications, id)` (`:862`). The caller never writes the value — it is the engine-resolved `collateralValueCents`.
- **Night caller / durability:** no posting at pledge time; the value is re-derived at each draw (`finance.ts#borrowOperatingLine:282-284`) and on release (`finance-credit.ts:970`). `deriveCollateralFunds` deletes every pre-existing `collateral_value:` key before rebuilding (`:779-788`), which is what makes a caller value or a stale season value inert.
- **Observation:** `COLLATERAL_PLEDGED` notice (`:865-878`); `creditPledgeView` (`credit.ts:861`) reports pending disbursement pledges read-only; `lienSaleStatusForLot` publishes the pledged badge (`lender.ts:893`).
- **Ledger effect:** none at pledge time — NAV is unchanged (pledging a stored lot leaves inventory NAV at delta 0, `scoring.ts` lien-agnostic basis). Value only raises operating-line headroom at `COLLATERAL_ADVANCE_PCT = 60` (`credit.ts:958`, `#pledgedCollateralHeadroomCents:992`).
- **Invariant:** `pledgedCollateralValueCents` sums only `collateral_value:` keys whose id is pledged (when applications are supplied) and not released (`:978-987`); non-finite values contribute 0.

No findings. This stage is source-verified pass; runtime success is not claimed.
