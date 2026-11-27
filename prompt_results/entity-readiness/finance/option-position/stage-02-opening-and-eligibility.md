# Stage 2 — Opening and eligibility (`option position`)

**Stage verdict: Partially functional (source-verified; OP-01, OP-03).**

| Gate | Evidence |
|---|---|
| Tool | `open_option` (domain `options`, phase `*`, action `open`) — `tools/registry/advanced-systems.ts:676-856`. |
| Schema | `schemaWithExtraArgs('open_option','options',{floorPriceCentsPerUnit:{type:'number'}})` plus generated keys (`contractId`, `side`, `quantity`, `strikeCentsPerUnit`, `expiresYearIndex`, `expiresDay`, `volatilityPct`, `underlyingPriceCents` — `:682-684`, `input-schema-fallbacks.json`). |
| Handler | Resolves catalog contract, side, quantity, strike; uses engine market close (`marketPrice`, `:704-708`); accepts caller expiry and floor (`:709-744`); premium via `optionPremiumTotalCents` with processor standing (`:753-761`); cash sufficiency check (`:765-771`); balanced premium/margin postings (`:772-829`). |
| Engine | `openOptionPosition` validates dates/quantity, computes position premium **without** standing factor (`options.ts:201-258`), `optionMarginCents` (`:186-198`). |
| Scheduler/Night | Expiry handled by Night financial lifecycle. |
| State/invariants | Position appended with issuer id (`positionId` caller-controlled but no duplicate check found in `open_option` — OP-01 note); advanced-systems invariants validate bounds. |
| Observation/alert | Result reports `underlyingPriceCents`, `priceSource: 'engine_close'`, `premiumCents`, `marginCents`, `daysRemaining`, `ignoredArgs`. |
| Ledger/NAV | Long pays premium (marketing debit / cash credit); short receives premium and posts margin (`:772-829`). |
| Symbols | `advanced-systems.ts#open_option:676-856`; `options.ts#openOptionPosition/#optionPremiumTotalCents`. |

## Evidence matrix

| Claim | Evidence class | Result |
|---|---|---|
| Cash debited once, unique id, rejected opening posts nothing | source-verified | Handler checks cash before posting and returns unchanged state on validation failure. |
| Underlying price engine-derived | source-verified | `marketPrice(market, contract.underlying_crop_id)` at `:704-708`; caller price ignored. |
| Caller-forged premium | source-verified refutation | No caller premium key is consumed; `optionPremiumTotalCents` uses engine close and standing. |
| Caller-forged expiry/floor | source-verified gap | `expiresYearIndex`, `expiresDay`, `floorPriceCentsPerUnit` are read from args (`:709-744`) — OP-01. |
| Fractional quantity | source-verified gap | `requirePositiveQuantity` only checks `Number.isFinite` and `> 0` (`options.ts:542-546`) — OP-03. |

**Findings:** OP-01, OP-02 (stage 3), OP-03. **Regressions:** positive — a long position opens at the engine close with catalog-floor premium; negative — a call with a caller `underlyingPriceCents` cannot change the premium and a fractional quantity returns a typed validation error.
