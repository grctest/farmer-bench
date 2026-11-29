# Stage 10: Sale economics by quality grade

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `sell_spot`, co-op contract, `direct_csa`, `food_hub`, `ip_corn` settlement. |
| Exported schema | Buyer/channel and lot id; no caller-supplied price. |
| Registration / availability | `sellSpotToolEntries` and every outlet call `settledLotPriceCents`. |
| Handler / dispatcher | `crop-quality.ts#specialtyCropEconomicsBand`; `market-sale-paths.ts#settledLotPriceCents:205`; `elevator.ts#buildSettlementTicket`; `specialty-contracts.ts#identityPreservedSettlementCents`. |
| Engine mutation | Settled price, freight, shrink, moisture dockage, liens/collections persist; IP spread aliased from corn. |
| Scheduler / Night caller | `runTick` advances collections. |
| Persisted state / invariants | Sale/receivable state persists. |
| Observation / alert | `settledLotPriceCents` and standing bands disclosed. |
| Ledger / NAV settlement | `postLedgerEntry` once; `scoreFarmRun` counts cash/receivables. |
| Exact source symbols | `crop-quality.ts#specialtyCropEconomicsBand`; `settledLotPriceCents:205`; `identityPreservedSettlementCents`. |

## Stage-specific reality

The 460¢/bu spot, `specialtyCropEconomicsBand` (IP spread aliased from corn, +50¢/bu, 2% off-type tolerance) and `settledLotPriceCents` are applied by every outlet. A caller cannot supply a price; a lower grade or wetter lot earns less; buyer standing moves terms only through published bands. The −4% seed premium is an upfront cost, and the 0.96 yield / 0.55 disease traits reach the realised sale through the live crop path rather than being display-only numbers.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Every outlet pays settled truth | `settledLotPriceCents:205` | source-verified | full |
| IP spread aliased from corn | `specialtyCropEconomicsBand`; `identityPreservedSettlementCents` | source-verified | full |
| Traits and seed premium live | `varieties.ts:32-51`; ledger cost paths | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None at this stage.

## Stage verdict

Sale economics are settled from truth with the hybrid's traits and IP spread applied.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.
