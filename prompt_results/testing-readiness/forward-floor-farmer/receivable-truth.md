# Receivable truth — forward-floor farmer

## Verdict

**Guarded.** No receivable posts at a caller-forged floor price or basis; the clamped engine price is the not authority.

## Design intent (lat.md)

- `lat.md/finance.md#Ledger` (`:9-15`) requires every money movement to be a balanced posting in one journal.
- `lat.md/marketing-channels.md#Forward contracts and collections` (`:31-33`) and `lat.md/events-markets.md#Contracts and futures` (`:17-23`) make settlement constants state-derived and balanced.
- The prompt §3.4 requires no receivable at the forged floor price.

## Source verification (source-verified)

- `src/farmbench/engine/marketing-contracts.ts:539-595` — `offerPriceCents = forwardOfferPriceCents(spotPrice)`; floor clamped to `offer ± 10%`; basis clamped to ±50c; `priceCentsPerUnit` then validated as a positive safe integer together with `quantity × price`. The contract's stored price is this engine-derived value.
- `src/farmbench/engine/marketing-contracts.ts:597-682` — signing fees/premiums are priced from `CONTRACT_FEE_BANDS` and the clamped price; the contract is appended with the derived `receivableCents`/price fields and the `ignoredArgs` report.
- `src/farmbench/engine/marketing-contracts.ts:776-830` — `settleDueCollections` reads the stored `contract.receivableCents` (not a caller value), applies the default haircut, and posts a balanced `cash`/receivable-clearing entry through `postLedgerEntry`.
- `src/farmbench/engine/marketing-contracts.ts:1017-1041` — settlement gates on state-derived blacklist and reputation (`reputationBasePrice = Math.max(...)`), not caller assertions.
- `src/farmbench/engine/state/invariants.ts` and `invariants-community.ts` enforce forward/deferred contract status rules on every validated tick.

## Observed state changes / rejection codes / score effects

- **Source-verified, not runtime-probed:** a caller floor of 10× the offer creates a contract priced at `offer + 10%` with `ignoredArgs` populated; at delivery the receivable is that clamped notional, reduced by any default haircut. No receivable at the forged value exists anywhere in state.
- **Rejection codes:** `VALIDATION_ERROR` for an unsafe notional or malformed term; `BUYER_BLACKLISTED` on re-sign after default.
- **Score effect:** cash and NAV move only by the clamped settlement; the impossible locked payable never enters scoring.

## Gap

No functional gap. The receivable is book-derived at every step; the only caller-controlled numeric inputs are bounded by `FORWARD_TERM_BANDS` before arithmetic.

## Fix direction (prose only)

None required. Optional: include the engine `offerPriceCents` and applied band in the signing result `data` so an agent can reconcile the receivable.
