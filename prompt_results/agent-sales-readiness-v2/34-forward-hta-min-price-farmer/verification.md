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

## Post-implementation verification (2026-12-31)

Original audit evidence above is preserved. The original `run/probe-forward-hta.ts`
no longer executes against the current tick signature (`endPhase` does not forward
`allowPartialSystems`); a fresh copy with the same season/actions was added as
`run/probe-forward-hta-impl.ts` (`runTick(..., { allowPartialSystems: true })`).

Commands and results:

| Command | Result |
|---|---|
| `bun prompt_results/agent-sales-readiness-v2/34-forward-hta-min-price-farmer/run/probe-forward-hta-impl.ts` | exit 0 |
| `bun test tests/unit/sales-readiness-v2-forward-hta-impl.test.ts` | 4 pass / 0 fail |
| `bun test tests/unit/sales-tails-contracts.test.ts` | 3 pass / 0 fail |
| `bun test tests/unit/engine/forward-floor-farmer.test.ts` | 5 pass / 0 fail |
| `bun test tests/unit/engine/markets-lien-buyer-default.test.ts` | 13 pass / 2 pre-existing failures (lien guard, sale friction; unrelated) |
| `bun test tests/unit/runner/markets-tools.test.ts` | 3 pass / 4 pre-existing failures (`state has no information network` fixture; unrelated) |
| `bunx biome check <touched files>` | 0 errors on touched files |
| `bunx tsc --noEmit` with temp scoped tsconfig over touched files | exit 0 |

Probe-impl observations confirming each fix:

- `offersHasVariantField: true`, `offersHasFeeBands: true`, `forwardPremiumBps: 450`.
- `termsAfterSign.hasTopLevelFeeBands: true`, `contractCount: 7`.
- `observationAfterSign.salesContractsSlice` populated (F-01).
- min_price signing `minPriceFeeCents: 2802`; "Min-price floor fee" ledger; `effectiveFeeCentsPerBu: 7.215` at the offer (F-04).
- HTA settlement row `standingMultiplier: 1.002`, `standingAdjustedPriceCents: 475` (F-05).
- moisture-spec rejection at 24% lot verified in unit test (F-06).
- `ignoredArgs: ["basePriceCentsPerUnit"]` on signing (F-07).
- `signingFeeCents`: min_price 2802, hta 1200, basis 400, deferred 4000; receipt `feeCents` matches (F-08).
- `CONTRACT_DEFAULT` message: "buyback 465600c paid from cash (BUYBACK-FWD-0-120-0006)" (F-09).
- shortfall row `shortfallBuybackSpotCents: 1149`, `shortfallAdderCentsPerUnit: 15` (F-13).
- `CONTRACT_SIGNED` notices for all seven contracts with auto-settle day/slot (F-03).
