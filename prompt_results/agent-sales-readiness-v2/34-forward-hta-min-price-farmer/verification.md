# Verification

Re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree, plus a fixed-seed `--seed 1` dispatcher probe (`run/probe-forward-hta.ts`, output `run/probe-forward-hta.output.txt`).

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences | Live-caller chain |
|---|---|---|---|---|---|
| `src/farmbench/engine/marketing-contracts.ts#signForwardContract` | yes | yes | yes | 5 | `tools/registry/markets.ts:862` (`sign_marketing_contract`) → `signForwardContract` |
| `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` | yes | yes | yes | 6 | `engine/market-system.ts:569` (`createMarketSystem`) → `engine/systems.ts:278` → tick |
| `src/farmbench/engine/marketing-contracts.ts#priceHtaContract` | yes | yes | yes | 3 | `tools/registry/markets.ts:1106` (`price_hta`) → `priceHtaContract`; state read by settlement |
| `src/farmbench/engine/marketing-contracts.ts#FORWARD_PREMIUM_BPS` | yes | yes | yes | 4 | `forwardOfferPriceCents` (`:425`) → `signForwardContract` (`:604`) → settlement price |
| `src/farmbench/engine/marketing-contracts.ts#MIN_PRICE_FEE_BPS` | yes | yes | yes | 3 | `signForwardContract` (`:668`) → `postLedgerEntry` "Min-price floor fee" |
| `src/farmbench/engine/marketing-contracts.ts#FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT` | yes | yes | yes | 5 | `settleDueForwardContracts` (`:1472`) → `payOrAccrue` buyback; also `contractCancelOutcome` (`:1727`) |
| `src/farmbench/engine/markets.ts#contractPricingType` | yes | yes | yes | 8 | `settleDueForwardContracts` (`:1287`), `roll_forward_contract`, `price_hta` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 | observation builder; `observe-views.ts#buildSalesObservationSlices` |

No prompt-named helper lacks a live caller. Helpers used only inside the settlement path (`forwardSettlementReceipt`, `forceMajeureReconciliationCents`, `settleDueCollections`) each have their single caller in `settleDueForwardContracts`; `contractRollOutcome`/`contractCancelOutcome` have callers in the registered `roll_forward_contract`/`cancel_forward_contract` tools. The only published helpers named by the marketing docs with no live settlement caller are the ones the docs already flag as advisory (`elevator.ts#elevatorSettlementCents`, `logistics.ts#scheduleHaulBooking`); neither is part of the four-variant forward settlement path.

## Source files cited

- `src/farmbench/engine/marketing-contracts.ts` — present
- `src/farmbench/engine/markets.ts` — present
- `src/farmbench/engine/market-system.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/calibrated-finance.ts` — present
- `src/farmbench/engine/buyer-standing.ts` — present
- `src/farmbench/engine/reputation.ts` — present
- `src/farmbench/tools/registry/markets.ts` — present
- `src/farmbench/tools/registry/observe.ts` — present
- `src/farmbench/tools/registry/quotes.ts` — present
- `src/farmbench/tools/registry/market-channels.ts` — present
- `src/farmbench/tools/registry/logistics.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts` / `.json` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/marketing-channels.md` | yes |
| `lat.md/events-markets.md` | yes |
| `lat.md/finance.md` | yes |

## Runtime probe

- Command: `bun prompt_results/agent-sales-readiness-v2/34-forward-hta-min-price-farmer/run/probe-forward-hta.ts`
- Seed: `1`; horizon: 365 days (1,460 ticks) advanced through `createMarketSystem` (the same system the standard tick set injects, and the only caller of `settleDueForwardContracts`).
- Tool calls: `get_market_offers`, `get_observation`, `sign_marketing_contract` ×9 (2 forged, 7 valid), `price_hta` ×2, `get_contract_terms`, `get_contract_settlement`.
- Result: exit 0, no harness errors, 7 contracts created, 6 settled/defaulted + 1 deferred-pay collected.
- Evidence class: `runtime-probed` for signing, fees, variant pricing, moisture gate, settlement, shortfall and the final 365-day cash/NAV/standing; `source-verified` for the observation-gate and deadline-hint code paths (confirmed by the probe's null contracts slice and null variant/fee fields).

## Evidence-class summary

| Claim class | Evidence |
|---|---|
| Variants sign and persist | probe (`contractResults` in probe JSON) |
| Fees are charged | probe cash deltas and ledger postings |
| Variant pricing branches are real | probe settlement amounts per contract |
| Moisture gate rejects | probe `moistureRejectedQuantity: 400`, shortfall 0 |
| Shortfall buyback posts | probe 465,600c penalty and ledger posting |
| Value reaches cash/NAV/standing | probe final day-365 totals |
| Observation slice never appears | probe null slice + `observe-views.ts:2822` writer-less counter |

## Summary

- Anchors checked: 8; missing: 0; zero-caller: 0; unexported: 0
- `lat.md` references unresolved: 0
- Fixed-seed season probe: executed (exit 0)
