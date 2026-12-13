# Stages 3-5: Hold, substitution, expiry

## Stage 3 - Hold

| Gate | Result | Evidence | Symbol |
| --- | --- | --- | --- |
| Exposed | Pass | source-verified | `record_returned_payment` and `clear_supplier_hold` in `src/farmbench/tools/registry/finance-credit.ts` |
| Reachable | Pass | source-verified | any agent can call `record_returned_payment` (it self-imposes a fee and rating downgrade); a saved/seed state can also carry the marker |
| Executed | Pass | source-verified | hold marker `supplier_hold[:supplierId]` written to `programsState.applications`; `clear_supplier_hold` removes it with a paid reinstatement or an existing reinstatement marker |
| Effective | **Partial** | source-verified | `checkCreditAvailability` refuses `supplier_credit` with `SUPPLIER_HOLD` (`src/farmbench/engine/credit.ts:679-680`); input ordering is cash-only and never consults the hold (SS-02) |
| Observable | Pass | source-verified | `get_credit_status`/request data returns `supplierHold`; clear tool returns `SUPPLIER_HOLD_RELEASED` |
| Recoverable | Pass | source-verified | `clear_supplier_hold` with `reinstate:true` posts the published fee, or an existing reinstatement marker clears it; `NO_HOLD` is non-destructive |
| Not stale-reissuable | Pass | source-verified | `record_returned_payment` deletes the matching reinstatement marker when it re-places a hold, so an old marker cannot clear a new hold |

## Stage 4 - Substitution

| Gate | Result | Evidence | Symbol |
| --- | --- | --- | --- |
| Exposed | Pass | source-verified | quote lists `substitutes`; `rationedSupplyQuantity` applies recovery |
| Reachable | Pass | source-verified | any active shock with published substitutes |
| Executed | Pass | source-verified | `input-market.ts:734-738`, `market-input-quote.ts:152-156`, `supply-shocks.ts:455-459` |
| Effective | **Partial** | source-verified | recovery is a flat `50%` uplift on the *same* product's delivered amount (`available = desired * min(1, ration/100 + recovery/100)`), not an actual alternate product; `substitutes` are never resolved against the catalog (SS-04) |
| Cannot mint extra inventory | Pass | source-verified | available is capped at 1.0 of desired and the order charges `unitPrice * fulfillable` |
| Observable | Pass | source-verified | `substituteUsed` and `substitutes` returned |

## Stage 5 - Expiry

| Gate | Result | Evidence | Symbol |
| --- | --- | --- | --- |
| Executed | Pass | source-verified | `expireSupplyShocks` maps expired active records to `expired` in `advanceSupplyShocks` |
| Effective | Pass | source-verified | quotes stop taxing once the record is expired or past its date; the standing effect persists in reputation (not rolled back with the shock) |
| Observable | Pass | source-verified | `SUPPLY_SHOCK_EXPIRED` notice appended once per record id |
| Durable | Pass | source-verified | expiry is absolute-day based (`yearIndex * 365 + day - 1`), surviving year boundaries |
