# Stage 5 - Provenance registers

Do `PROVISIONAL_REGISTER` and `SOURCE_REGISTER` actually back the quoted base prices, or are they dead data?

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Verdict |
|---|---|---|---|
| Provisional register is loaded and asserted | `src/farmbench/catalog/provisional.ts:53`; `src/farmbench/catalog/loader.ts:331-341` | source-verified | Live |
| Source register is loaded and asserted | `src/farmbench/catalog/source-register.ts:63`; `loader.ts:331-341` | source-verified | Live |
| Either register carries a base-price constant | no row in `provisional.ts` or `source-register.ts` for `BASE_PRICES_CENTS`/`DEFAULT_PRICE_PROFILES` | source-verified | **Fail** |
| Required-id coverage is enforced | `REQUIRED_SOURCE_CONSTANT_IDS` `source-register.ts:1517+` | source-verified | Pass for listed ids |
| Registers back other engine constants | e.g. fish price `provisional.ts:835`; options pct `:388-403` | source-verified | Pass |

## Trace

- `PROVISIONAL_REGISTER` is a list of `{constantId, value, owner, issue, tolerancePct, unit, sourceId, limitation}`.
- `SOURCE_REGISTER` is a list of `SourceRecord` rows with citation, confidence, edition and test id.
- `assertProvisionalCoverage` / `assertSourceRegister` validate shape and cross-links at catalog load.
- Base prices are attributed through the crop catalog instead (`scenario.ts:647-665`).

## What works

The registers are not dead data: they are loaded, validated and cross-referenced, and they back many engine constants. They also feed the evidence-status report.

## What is broken

They do not back the quoted base prices at all. A reader looking for the source of `BASE_PRICES_CENTS` in the registers finds nothing; the real binding is the crop catalog. The fallback literals are therefore unregistered.

## How to fix

Register the fallback base-price constants (or delete them in favour of a required catalog) and note in the register that catalog crop economics is the live authority for base prices.
