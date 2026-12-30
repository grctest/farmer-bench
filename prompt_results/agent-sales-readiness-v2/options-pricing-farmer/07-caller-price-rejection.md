# 07 — Caller-price rejection

## Question

Is a caller-supplied premium or mark rejected in favour of the engine-derived quote?

## Docs contract

- `lat.md/enterprise-economics.md#Options and negotiation` — the quote adds intrinsic plus sqrt-of-time from the engine close; caller marks never enter.
- `lat.md/events-markets.md#Markets and prices` — every quote is derived from persisted market state; a forged quote cannot move cash.
- `lat.md/tool-domains.md#Schema fallbacks#Ignored argument policy` — every declared argument is honoured, echoed in `ignoredArgs`, or rejected with `unsupportedArgs`; no silent ignores.
- `lat.md/tools.md#Agent tools` — schema-vs-handler parity is enforced by `tests/unit/tool-schema-parity.test.ts`; caller-price aliases derive from `IGNORED_SALE_PRICE_ARGS`.

## Source verify

- `src/farmbench/tools/registry/advanced-systems.ts#open_option` (lines 1077-1085, 1140-1160) reads `marketPrice(market, contract.underlying_crop_id)` and passes it into `openOptionPosition`; it never reads `input.underlyingPriceCents`, `premiumCentsPerUnit` or `markPriceCents`. `ignoredArgs` covers `IGNORED_SALE_PRICE_ARGS`, `floorPriceCentsPerUnit`, `volatilityPct`, `exercise`, and capped `expiresYearIndex`/`expiresDay`.
- `settle_option` (lines 1351-1367) computes `callerMark = numberArg(input, 'underlyingPriceCents', NaN)` only to echo it in `ignoredArgs`; the engine close is used for `optionInTheMoney` and settlement. Caller `exercise` is also ignored and echoed.
- `src/farmbench/engine/options.ts#quoteOptionPremiumCents` has no caller price parameter; `openOptionPosition` accepts `underlyingPriceCents` only from the engine.
- `input-schema-fallbacks.ts` `PRICE_ARGS_USED_BY_TOOL` lists `open_option`/`settle_option` `underlyingPriceCents` as read-for-echo; `premiumCentsPerUnit`, `markPriceCents` and `priceCents` are absent from the closed provider schema and filter out as `additionalProperties`.
- `expiresYearIndex`/`expiresDay` requests are capped to the listed series (never extended) in `openOptionPosition` and `open_option`.

## Probe evidence (`seed: '1'`)

- `OPEN_FORGED_PRICE_PROPS`: passing `premiumCentsPerUnit: 1`, `markPriceCents: 1`, `priceCents: 1` returned `VALIDATION_ERROR` with three "must NOT have additional properties" issues and `ignoredArgs: ["priceCents"]`.
- `OPEN_LONG` with `underlyingPriceCents: 1` still priced at the engine close (460c → 63c/unit) and returned `ignoredArgs: ["underlyingPriceCents"]`.
- `OPEN_SHORT` with `underlyingPriceCents: 999999`, `volatilityPct: 99`, `exercise: true` still priced at 460c → 63c/unit and returned `ignoredArgs: ["underlyingPriceCents","volatilityPct","exercise"]`.
- `SETTLE_LONG_FORGED_PRICE` with `underlyingPriceCents: 999999` and `exercise: false` settled at the engine close 475c, `reason: "exercised"`, paid 7500c, and returned `ignoredArgs: ["underlyingPriceCents","exercise"]`.
- Engine close at settlement was `475` (`SETTLE_LONG_FORGED_PRICE.engineSpotCents`), confirming the forged 999999 did not enter.

## Verdict

**Works.** Caller-supplied premiums, marks and settlement prices cannot move cash. The dispatcher either rejects the extra price property at the boundary or accepts it only as an echo in `ignoredArgs`, and the engine close wins. The only residual issue is F-05 (accepted keys such as `daysRemaining` on `open_option` and `contract_id`/`days` on `get_option_contracts` that are neither honoured nor echoed), which is a policy defect rather than an economic exploit.

## Fix

- F-05: bring remaining option-tool argument keys into compliance with the ignored-argument policy (honour, echo, or reject).
- Keep the closed-schema rejection for `premiumCentsPerUnit`/`markPriceCents`/`priceCents` and add a schema-parity regression test for the option tools.
