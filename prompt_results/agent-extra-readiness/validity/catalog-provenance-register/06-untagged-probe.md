# Stage 6 — Untagged probe

## Documented intent

The persona brief asks an agent to build/load a `--seed 1` catalog bundle, introduce an untagged price constant, and see whether the registers or the bundle hash block publication. Registers are supposed to reject unsourced constants; the hash is supposed to pin tagged constants.

## Probe (actually executed, no source tags hand-edited in the repository)

The probe cloned the loaded clean bundle in memory and changed only a catalog price value and its inline tag:

- `products.products[0].base_price.amount_cents`: `12 → 99999`
- `products.products[0].provenance.source`: `'24 §4 starting inventory' → 'UNREGISTERED-UNTAGGED-PRICE'`

Observed result:

```
CLEAN_CATALOG_HASH = 22b2ffe4c777756b86348f4045a6e412b800cbe86c6566600582fe1c30c9c7cb
UNTAGGED_PRICE_PROBE = {"originalPrice":12,"injectedPrice":99999,"loadRejected":false,
  "buildError":null,"hashChanged":true,
  "injectedHash":"f83363cb979503480271f51abff18e7362899906f625bbc35a84f1c2714a75cb"}
RUN_WITH_UNTAGGED_PRICE = {"seed":"1","catalogHash":"f83363cb…","advancedPhases":4}
```

`createRun({seed:'1', catalog: buildCatalogBundle(injected)})` created the run; `createSession` and four `invokeTool('end_phase')` calls advanced the clock. The untagged price was not blocked from reaching the run.

## What works

- The bundle hash does change when a catalog value changes, so the edit is at least fingerprinted.
- The dispatcher accepts an injected catalog through `CreateRunOptions.catalog` (`facade.ts:40-42`), which makes this end-to-end probe possible through the public API.

## What is broken or missing

- `buildCatalogBundle` (`loader.ts:286`) did not reject the untagged constant; `assertSourceRegister` (`source-register.ts:1449`) and `assertProvisionalCoverage` (`provisional.ts:899`) were not invoked.
- The inline `provenance` field is not a validated tag: it is hashed as data and can be set to any string.
- No tool surface lets the agent add or inspect a tag during play, so even a cooperative agent cannot self-certify the constant.

## Fix

Enforce the four register assertions inside `buildCatalogBundle`, require every price-bearing catalog row's `provenance.sourceId` to resolve in `SOURCE_REGISTER` or `PROVISIONAL_REGISTER`, and reject unknown/untagged sources with a typed `FarmBenchValidationError` before `hashCatalogBundle` runs.
