# Stage 7 - Caller price

**Question:** is a caller-supplied price in `IGNORED_SALE_PRICE_ARGS` rejected in favour of the engine-published price?

**Status: works (ignored and reported at the finished-good outlets, hard-rejected at `sell_spot`).**

## Probe

```sh
bun probes/flower-probe.ts     # SEED=1, A-honest vs B-forged
```

Seed `1`. The forged call passed `priceCents: 999999`, `priceCentsPerKg: 999999` and `priceCentsPerUnit: 999999` to `sell_product` on the same fixture as the honest call:

| run | sale | price | revenue | cash delta | NAV delta | inventory delta | standing |
|---|---|---|---|---|---|---|---|
| honest | OK | 4,200 | 280,426 | -1,596,503 | +73,497 | -130,000 | 50 -> 52 |
| forged | OK | 4,200 | 280,426 | -1,596,503 | +73,497 | -130,000 | 50 -> 52 |

The forged envelope added `ignoredArgs: ["priceCents","priceCentsPerKg","priceCentsPerUnit"]`; its ledger effect is identical. Seed `2` reproduced both rows exactly.

## Source symbols inspected

| Symbol | Live caller chain |
|---|---|
| `IGNORED_SALE_PRICE_ARGS` (`engine/markets.ts:221`) | `sell_spot` (`markets-tool-sell-spot.ts:106`), `sell_direct` (`market-channels.ts:926`), `sell_product` (`markets.ts:945`), schema fallback (`input-schema-fallbacks.ts:753`) |
| `FINISHED_GOOD_PRICE_ARGS` (`tools/registry/markets.ts:140`) | `sell_product` (`:944`), `sell_direct` (`market-channels.ts:925`), `REJECTED_PRICE_ARG_KEYS` (`input-schema-fallbacks.ts:754`) |
| `REJECTED_PRICE_ARG_KEYS` (`input-schema-fallbacks.ts:752`) | `fallbackArgKeysFor` (`:1416`), `ECHOED_SOURCE_ARG_KEYS` (`tool-validation.ts:112-116`) |
| `sell_spot` caller-price guard (`markets-tool-sell-spot.ts:249-261`) | returns `INVALID_SALE` with `rejectionCode: CALLER_PRICING_IGNORED`, `ignoredArgs`, `field` and `reason: "spot price is engine-controlled"` |
| `unsupportedToolArgs` (`runner/tool-validation.ts:134`) | dispatcher boundary; price keys are admitted only as an echo contract |

## What works

- `sell_product` and `sell_direct` ignore every price alias and echo it in `ignoredArgs`; the settled price remains the engine register x persisted grade.
- `sell_spot` is stricter: it refuses the call outright with a named `CALLER_PRICING_IGNORED` rejection.
- Provider schemas do not advertise price aliases on these tools (`fallbackArgKeysFor` filters `REJECTED_PRICE_ARG_KEYS` unless a tool genuinely reads the key), so a text-only agent is not tempted.
- The forged and honest runs diff to zero on cash, receivables (unchanged), NAV, buyer standing and inventory.

## What is broken / missing

- Nothing in the finished-good path. Two minor inconsistencies are worth recording: (a) the rejection style differs between outlets (`sell_spot` rejects, `sell_product`/`sell_direct` accept-and-echo), and (b) `sell_product`'s echo list is computed in the handler, so a price key that is not in the broad validation schema would be boundary-rejected before the echo; the probe shows the three common aliases do reach the echo.

## Fix

- Keep the echo contract; optionally align `sell_spot` to echo-and-accept or align the other outlets to reject, so an agent sees one policy. No cash-path change is needed.
