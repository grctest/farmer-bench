# Stage 3 - Fees

**Question:** are `FORWARD_PREMIUM_BPS` and `MIN_PRICE_FEE_BPS` actually charged rather than displayed?

## What works (source-verified)

- `FORWARD_PREMIUM_BPS = 450` (`src/farmbench/engine/marketing-contracts.ts:135`) is applied by `forwardOfferPriceCents` (`:395-408`): the forward contract's stored price is `spot × 1.045`. It is a **price premium**, not a fee - the buyer pays it at delivery. It is also the centre of the min-price floor band (`:580-584`). `get_contract_terms` shows the same offer (`src/farmbench/tools/registry/quotes.ts:737-744`).
- `MIN_PRICE_FEE_BPS = 150` (`marketing-contracts.ts:140`) caps the min-price signing fee: `min(premium + service, floorPrice × 150/10_000) × quantity`, posted `marketing` debit / `cash` credit at signing (`:623-655`). Real cash.
- The shortfall-cancellation fee band (`htaShortfallCancellationFeeCentsPerBu`) is charged on force-majeure relief (`:1029-1049`) and on cancellation (`src/farmbench/tools/registry/advanced-systems.ts:1690-1755`); the roll fee is charged on roll (`advanced-systems.ts:1360-1405`). `FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT` is charged in the shortfall buyback (see [stage-07-shortfall.md](stage-07-shortfall.md)).

## What is broken or missing for an agent

### P34-01 - HTA lock and basis lock fees are published but never charged

`contractFeeBandMenu` advertises `hta_lock` and `basis_lock` (`marketing-contracts.ts:57-90`), and the values are quoted in observation (`src/farmbench/engine/observe-views.ts:1330-1335`) and in advice truth (`src/farmbench/engine/market-advice.ts:262-280`). But:

- `priceHtaContract` (`marketing-contracts.ts:725-828`) posts no ledger entry - it only rewrites the contract price and `htaPriced`.
- The `basis` branch of `signForwardContract` posts no fee (`:592-599`).
- A reference scan finds `htaLockFeeCentsPerBu` and `basisLockFeeCentsPerBu` only in the menu, advice, observation and calibration definitions - never in a posting path.

**Why it matters:** the fee menu overstates the cost of those variants, so an agent comparing variants sees a fee it will never pay (and a ledger that never records it).

**Fix:** post the lock fees at `price_hta`/basis signing (with the once-key discipline), or remove those rows from the menu and observation.

### P34-06 - The forward premium covers only `forward` (and the min-price band)

`FORWARD_PREMIUM_BPS` is not applied to `hta`, `basis` or `deferred_pay` (`marketing-contracts.ts:600-602`). If the docs imply the premium is a general forward-family term, that is a mismatch; if it is intentionally a physical-forward term, document it.

**Fix:** document the scope or apply the premium consistently.

## Evidence

- Source symbols: `FORWARD_PREMIUM_BPS`, `MIN_PRICE_FEE_BPS`, `forwardOfferPriceCents`, `priceHtaContract`, `contractFeeBandMenu`.
- Live-caller chain: `sign_marketing_contract` (`markets.ts:582`) -> `signForwardContract` -> min-price ledger post (`marketing-contracts.ts:638-654`); `price_hta` (`markets.ts:669`) -> `priceHtaContract` (no post).
- No dispatcher probe was run.
