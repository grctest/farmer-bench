# Stage 7 - Settlement ticket

- **Status: works, with one strictness gap.** Both tools settle immediately through balanced ledger postings and publish an engine-derived quote. A caller-supplied price never moves the gross; it is ignored and echoed (`priceCents` on the structure sale; `salePriceCents`/`costBasisCents` on the land sale) or rejected by the schema (the main structure price spellings).

## Symbols and paths

- `src/farmbench/tools/registry/structures.ts#structuresToolEntries` - sale data at :340-352; entries at :260-297.
- `src/farmbench/tools/registry/leases.ts#sell_land` - data at :1283-1305; ledger at :1196-1242.
- `src/farmbench/engine/ledger.ts#postLedgerEntry` (balanced posting), `#accountBalanceCents`.
- `src/farmbench/runner/dispatcher.ts#assertSourceDerivedArgs` (:158-184) discloses every ignored caller price key in `ignoredArgs`.
- `src/farmbench/tools/input-schema-fallbacks.ts#REJECTED_PRICE_ARG_KEYS` (:752-762).

## What works (probe)

- **Structure ticket** (`sell_structure barn`): `{structureId, structureName, condition:70, grossCents:2500000, commissionCents:75000, transportCents:15000, proceedsCents:2410000, bookValueCents:2500000, gainCents:0, lossCents:90000, ignoredArgs:[]}`. Cash posting is a debit of 2,410,000; the asset credit and loss debit balance it.
- **Land ticket** (`sell_land crp_ready_strip_35`): `{parcelId, acres:35, salePriceCents:6426000, costBasisCents:6426000, capitalGainCents:0, closingCostsCents:128520, netCashCents:6297480, mortgagePayoffCents:0, cashProceedsCents:6297480, termLoanIds:[], bookQuoteCents:6426000, revaluationApplied:false, priceSource:'engine_quote', basisSource:'parcel_state', ignoredArgs:[...], callerPricing:{status:'ignored', reason:...}, clearedStands:[]}`.
- **No receivable is created**: both sales debit cash immediately. There is no buyer identity, so no buyer standing moves either.
- **Caller price cannot set the gross**: `sell_structure` with `priceCents` returned `ignoredArgs:['priceCents']` and the engine gross; `sell_structure` with `salePriceCents`/`transportCents`/`marketValueCents` was refused at the boundary (`VALIDATION_ERROR ... additional properties`); `sell_land` with `salePriceCents`/`costBasisCents` returned `ignoredArgs` and the engine quote.
- Ledger balance holds on the land probe: `postLedgerEntry` rejects an unbalanced posting, and the sale's cash debit + professional-fee debit equal the land credit + gain credit.

## What is broken or missing

1. **The strict "must be rejected" contract is not met for `priceCents`/`salePriceCents` on land.** The project's ignored-argument policy is echo-not-reject (`tool-domains#Ignored argument policy`), and the handlers follow it. A prompt that requires rejection would fail this call; a prompt that accepts disclosure passes.
2. **The structure ticket's `bookValueCents` is the gross quote, not a carrying basis**, so `gainCents` is always 0 and `lossCents` is always commission + transport (stage 2). The ticket looks reconciled but reports a mechanical loss on every sale.
3. **The land ticket does not report a loss.** On a loss sale it still emits `capitalGainCents: 0` with no `lossCents`, while cash and the land account diverge (stage 5).
4. **No persisted ticket id.** The envelope data is the only ticket; a replay is protected by the dispatcher idempotency key, not by a settlement record. That is acceptable for a synchronous sale but means there is nothing to reconcile later.

## Fix

- Decide the contract: keep echo-and-disclose (and change the prompt wording), or reject price keys on these two tools. Do not leave the prompt and the policy disagreeing.
- Derive the structure ticket's carrying basis from the ledger/asset record and publish signed `gainCents`/`lossCents`; publish `lossCents` on the land ticket too.
- Optionally stamp a settlement id (posting id) on the ticket for later reconciliation.
