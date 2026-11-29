# Stage 10: Sale economics by quality grade

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `sell_spot`, co-op contract, `direct_csa`, `food_hub`, `ip_corn` settlement. |
| Exported schema | Buyer/channel and lot id; no caller-supplied price. |
| Registration / availability | `sellSpotToolEntries` and every outlet call the same settlement authority. |
| Handler / dispatcher | `market-sale-paths.ts#settledLotPriceCents:205`; `elevator.ts#buildSettlementTicket`; `grade-discounts.ts#GRADE_DISCOUNTS`; `specialty-contracts.ts#identityPreservedSettlementCents`; `contractSettlementCents`. |
| Engine mutation | Settled price, freight, shrink, moisture dockage, liens and collections persist on the sale. |
| Scheduler / Night caller | `runTick` advances collections; Night settles receivables. |
| Persisted state / invariants | Sale/receivable state persists; invariant hub validates. |
| Observation / alert | `settledLotPriceCents` and buyer standing bands disclosed. |
| Ledger / NAV settlement | `postLedgerEntry` posts once; `scoreFarmRun` counts cash/receivables. |
| Exact source symbols | `market-sale-paths.ts#settledLotPriceCents:205`; `elevator.ts#buildSettlementTicket`; `tools/input-schema-fallbacks.ts#fallbackArgKeysFor`. |

## Stage-specific reality

The 460¢/bu spot reference, `GRADE_DISCOUNTS`, `settledLotPriceCents`, `buildSettlementTicket` and IP settlement (+50¢/bu, 2% off-type tolerance) are applied by **every** outlet, not just `sell_spot`. A caller cannot supply a price, `sell_spot` with `scheduleHaul:true` agrees with the `sell_product` redirect, and a lower grade or wetter lot earns less cash. Buyer standing moves price/terms only through published bands.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Every outlet pays settled truth | `settledLotPriceCents:205` called by all outlets | source-verified | full |
| Grade/moisture affect price | `GRADE_DISCOUNTS`, `buildSettlementTicket` | source-verified | full |
| No caller price override | closed schema; `settledLotPriceCents` engine-owned | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None at this stage.

## Stage verdict

All sale outlets pay the same settled truth with no caller price override.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.
