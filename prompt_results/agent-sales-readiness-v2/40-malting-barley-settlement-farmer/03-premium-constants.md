# Premium constants

## Scope

Are `MALTING_PREMIUM_CENTS_PER_BU` and `MALTING_FEED_DISCOUNT_CENTS_PER_BU` consumed by a payment?

## What works

- Both constants live in `src/farmbench/engine/market-sale-paths.ts:907-908` (`150` and `40`).
- Both are consumed by a live payment in the specialty contract branch: `markets-specialty.ts:1683-1705` computes `feedPrice = price - 40`, `contractPrice = price + 150`, then calls `maltingBarleySettlementCents`.
- Both are consumed by a live payment in the elevator branch: `logistics.ts:1980-1994` calls `maltingBarleySettlementCents` with `price + 150` and `price - 40`, then hands the resulting per-unit price to `sellSpotLot`.
- Probe `HELPER_SETTLEMENT`: 1,000 bu at contract 600 / feed 410 → 600,000c in spec, 410,000c out of spec; a caller discount of 9,999 is clamped to 40 c/bu → 370,000c.
- Probe `SETTLE_IN_SPEC` / `SETTLE_OUT_OF_SPEC`: concrete cash deltas are 600,000c and 356,000c for 1,000 bu, matching the 150 premium and the 40 feed discount layered on the grade-adjusted market quote.
- The premium is published by `get_quality_schedule` (`maltingPremiumCentsPerBu: 150`, `quotes.ts:433`) and `get_specialty_terms` (`premiumCentsPerBu: 150`).

## What is broken or missing

- **The constants are not scoped to a signed contract.** The elevator branch reads only `cropId === 'barley' && grade in {malting, feed}` (`logistics.ts:1956-1959`); no contract, no documents, no identity record and no delivery window are required. Probe `ELEVATOR_MALT` paid 600,000c with `maltingApplied: true` on a state with no signed malting contract.
- **The feed discount is invisible before sale.** No read tool publishes `MALTING_FEED_DISCOUNT_CENTS_PER_BU`; `get_quality_schedule` publishes only the premium. The agent cannot price the out-of-spec fallback before committing.
- **The malting premium is payable through the generic IP branch.** `markets-specialty.ts:1512-1517` adds `specialtyProgrammePremiumCentsPerBu(programmeId)` (150 for `malting_barley`) whenever a persisted `malting_barley` identity passes the identity gates, without the protein/moisture/germination claim. Probe `NO_CONTRACT_OUT_OF_SPEC` paid 546,000c (feed quote 396 + 150) for an out-of-spec, feed-grade lot.

## Evidence

- Source: `src/farmbench/engine/market-sale-paths.ts#MALTING_PREMIUM_CENTS_PER_BU`, `#MALTING_FEED_DISCOUNT_CENTS_PER_BU`; live callers `src/farmbench/tools/registry/markets-specialty.ts:1685-1687`, `src/farmbench/tools/registry/logistics.ts:1982-1985`.
- Probe (seed 1): `helpers`, `settle`, `elevator`, `noContractOutOfSpec`, `sampleBypass` in [probes/malting-probe.ts](probes/malting-probe.ts).

## Status

- Evidence class: `source-verified` and `runtime-probed`
- Outcome: **working in the contract path, leaky elsewhere** — the constants reach cash exactly as published, but they also reach cash without the contract/spec that is supposed to govern them.
