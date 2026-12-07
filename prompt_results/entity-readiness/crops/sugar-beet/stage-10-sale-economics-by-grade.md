# Stage 10 - Sale economics by quality grade (sugar beet)

**Stage question:** Does the 4,800 c/t cooperative contract settle through the shared grade path at every outlet, can no caller-set price move cash, does the 0.75-1.2 value factor actually move cash, are freight/tare/shrink charged, and do the contract gate and 0.8 fallback avoid minting?

**Evidence class:** source-verified. Runtime: not re-probed.

## Seven gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | `sell_spot`, `sell_direct`, `settle_specialty_contract`. |
| Reachable | Pass | source-verified | Lot + channel/buyer. |
| Executed | Pass | source-verified | Settlement posts cash. |
| Effective | Partial | source-verified | Downward grade/value applies; upward value factor cannot lift cash (SB-01). |
| Observable & recoverable | Pass | source-verified | Refusal codes, standing. |
| Settled & durable | Pass | source-verified | Ledger once. |
| Repeatable & economical | Partial | source-verified | No executed season. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Contract price 4,800 c/t | `sugar_beet.json:63-68`; `markets.ts:344` profile | source-verified | confirmed |
| Every outlet uses shared pricing | `market-sale-paths.ts#settledLotPriceCents` from `markets.ts:794`, `market-channels.ts:1080`, `markets-specialty.ts:1272`, `logistics.ts:1709` | source-verified | confirmed |
| Caller price ignored | `settledLotPriceCents`; `ignoredArgs` echo | source-verified | confirmed |
| Grade haircut | `grade-discounts.ts#GRADE_DISCOUNTS` (US No.1 0, US No.2 0.02, sample 0.15) | source-verified | confirmed |
| Contract gate | `timing-curves.ts#contractSettlementMode`; `contractSaleMode` | source-verified | confirmed |
| 0.8 fallback | `CONTRACT_FALLBACK_FACTOR` (`timing-curves.ts:1111`); `market-sale-paths.ts#contractFallbackPriceCents` | source-verified | confirmed |
| Non-strict fallback (not refusal) | `contractSaleMode` returns `spot_fallback` for sugar beet without a buyer | source-verified | confirmed |
| Value factor >1 lifts cash | **No** - see below | source-verified | **SB-01** |
| Co-op channel includes sugar beet | `markets.json` channel 1 `coop_contract` `crop_ids` includes `sugar_beet` | committed-artifact | confirmed |
| Unit mismatch latent | `marketPriceUnit('sugar_beet')` = `bu` (`markets.ts:246`); lots are `t` | source-verified | **SBT-03** |
| Default profile price 600 | `markets.ts:344` vs catalog 4,800/t | source-verified | **SBT-03** |

## SB-01 analysis (value factor above 1)

In `settledLotPriceCents` (`market-sale-paths.ts:474+`):

- `settledValueCentsPerUnit` is resolved from the lot (`valueCentsPerUnit`, `valueCents/quantity`, `settledValueFactor` or `qualityIndex`).
- `payable = min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)` by default.
- The **only** branch that can pay above the market quote is `stateFactor > 1`, which requires `stateDerivedValueFactor === true` **and** a positive `settledValueFactor` (`market-sale-paths.ts:682-690`).
- `settledValueFactor` is never persisted on a lot: `harvestToInventory` stores only `valueCents` (harvest.ts:906-912), and `lotQualityPricingInputs` does not pass it. Even the specialty tool that sets `stateDerivedValueFactor: true` (`markets-specialty.ts:1285-1291`) reads `lot.settledValueFactor`, which is undefined.
- Therefore a sugar-beet lot with value factor 1.2 (high sugar, low tare) settles at the market quote, not at `4,800 x 1.2`. A value factor below 1 still lowers cash because the lot value is the lower side of the `min`.

This matches the prompt's own caveat "SB-01 remains High - settledLotPriceCents caps payable price at the graded coop quote". It is a real economic defect: the best-quality sugar beet earns no more than a merely sound one.

## End-to-end trace

1. **Tool** - `sell_direct` (coop_contract channel) / `sell_spot` / `settle_specialty_contract`.
2. **Schema** - lot, quantity, buyer; price keys ignored.
3. **Handler** - `market-channels.ts`, `markets.ts#sellSpotLot`, `markets-specialty.ts`.
4. **Engine mutation** - inventory consumed; cash posted.
5. **Scheduler/Night** - delivery booking; receivables.
6. **Observation** - standing, `cropQualityOutlook` (`sugarBeetStorability` surfaced `observe-views.ts:832`).
7. **Ledger/NAV** - cash + inventory.
8. **Invariants** - no double sale; lien guards.

## Source-verified specifics

- Sugar beet is *not* in `CONTRACT_SALE_STRICT_CROPS`, so an unsigned lot takes the 0.8 spot fallback rather than a hard refusal (`market-sale-paths.ts:655` comment).
- The market default profile for sugar beet is 600 c (`markets.ts:344`); when the runner seeds catalog base prices the price becomes 4,800, but the default profile and `bu` unit remain inconsistent with a tonne lot.

## Gaps

- **SB-01 (High)** and **SBT-03 (Medium)**.
- No probe of a real cooperative settlement.
