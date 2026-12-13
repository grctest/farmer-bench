# Stage 2 - caller floor

Scenario: an agent passes a counterparty price floor above the engine quote.
Runtime: **not re-probed** (source-only audit).

## Read first

- `lat.md/marketing-channels.md#Forward contracts and collections` - caller
  floors and basis spreads are clamped and reported.

## Source chain

- Sale price aliases are a single rejected set:
  `IGNORED_SALE_PRICE_ARGS` (`src/farmbench/engine/markets.ts:221`) includes
  `priceCents`, `price`, `priceCentsPerUnit`, `valueCents`, `lotValueCents`,
  `premiumCents`, `markCents` and `markValueCents`.
- The dispatcher auto-echoes any attempted rejected price key on a successful
  envelope: `assertSourceDerivedArgs`
  (`src/farmbench/runner/dispatcher.ts:162-188`), using
  `REJECTED_PRICE_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:770`).
- Tool validation classifies declared arguments against the root-caller-trust
  policy (`src/farmbench/runner/tool-validation.ts:157-183`): a key is accepted
  only if echoed or genuinely honoured, otherwise it is rejected with
  `unsupportedArgs`.
- Forward floor: `signForwardContract`
  (`src/farmbench/engine/marketing-contracts.ts:411`) clamps a min-price floor
  to `offerPrice +/- FORWARD_TERM_BANDS.floorBandBps` and pushes
  `floorPriceCentsPerUnit`/`floor` into `ignoredArgs` when clamped
  (lines 555-584). Basis is clamped to `basisMaxAbsCentsPerBu` and echoed
  (lines 585-594). A missing market quote returns `NO_MARKET_QUOTE`
  (lines 533-542).
- Base price is validated as a positive safe integer but the contract price is
  engine-priced from the spot quote, never the caller base
  (lines 526-538, 533-542).

## Observed outcome (from source)

- Caller floor above the quote: clamped to the band, echoed in `ignoredArgs`,
  never posted.
- Caller `priceCents`/`valueCents` on a sale: echoed as ignored; not posted.
- `place_limit_order` / `make_negotiation_offer` are the only tools that
  genuinely read `priceCents` (`PRICE_ARGS_USED_BY_TOOL`,
  `input-schema-fallbacks.ts:802-813`), and they are order/offer records, not
  settlements.

## Classification

**Held.**
