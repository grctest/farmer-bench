# Stage 5 - Provenance registers

Do `PROVISIONAL_REGISTER` and `SOURCE_REGISTER` actually back the quoted base
prices, or are they dead data?

**Verdict: Partially functional - the registers are live but do not cover base
prices.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Provisional register | many tagged estimates (weather, soils, fish price, FSA prices, ...) | `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER` |
| Coverage gate | asserts every tagged constant has a row | `src/farmbench/catalog/provisional.ts#assertProvisionalCoverage` |
| Source register | rows with confidence/tolerance/edition; URLs null | `src/farmbench/catalog/source-register.ts#SOURCE_REGISTER` |
| Required constants | 95-id list; no market base-price id | `src/farmbench/catalog/source-register.ts:1517-...` |
| Base price backing | none: no crop base-price row in either register | grep `PROVISIONAL_REGISTER`/`REQUIRED_SOURCE_CONSTANT_IDS` for market/corn/price |
| Actual base-price provenance | catalog crop `provenance.economics` | `src/farmbench/engine/scenario.ts:647-665` |

## Trace

Both registers are consumed for many constants (provisional coverage fails
closed; the source register drives provenance gap reports), so they are not
dead data in general. But neither contains the market base prices: the market
profile literals (`markets.ts:343-480`) are outside their coverage, and the
catalog base prices are covered by catalog provenance rather than the register.
The prompt's "untagged in both registers" suspicion is therefore true for the
code-literal base prices, and false for the run-opening catalog prices, which
do carry provenance.

## What works

- Registers are enforced and reported.
- Catalog crop prices carry per-crop provenance at run creation.

## What is broken

- The fallback base-price literals and seasonal peaks have no register row
  (LO-4).

## Fix

Add the market fallback constants to `PROVISIONAL_REGISTER` and the required
source ids (or remove the fallback), keeping the catalog provenance for run
opening.

## Evidence class

source-verified.
