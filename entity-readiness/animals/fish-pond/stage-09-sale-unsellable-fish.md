# Stage 9 — When to sell, price by grade, unsellable and low-grade fish

**Stage verdict: Partially functional.** `sell_fish` consumes persisted lot value, enforces inventory and lien gates, and never lets a buyer set a price; but it ignores the persisted lot grade, hardcodes `'US No. 1'`, and the graded-market cap silently removes the advertised A-grade premium.

## Evidence matrix

| Gate | Status | Evidence | Source symbol |
|---|---|---|---|
| Exposed | Pass | `sell_fish` registered once, domain `markets`, phase `M/A/E`, provider-visible | `crop-animal-expansion.ts:503-539`; `registry.ts:380-441` |
| Reachable | Pass | Requires an integer positive `quantityLb` and available `fish` lots; lien guard runs first | `:511-529`; `animal-enterprises.ts:746-755` |
| Executed | Pass | Consumes lots FIFO, posts cash / `livestock_sales`, re-derives cash from ledger | `:756-805` |
| Effective | Fail for grade | Hardcoded `grade:'US No. 1'` in `settledLotPriceCents`; lot.grade A/B/C never reaches pricing | `:768-774`; `market-sale-paths.ts:111-121,153-173` |
| Observable & recoverable | Partial | Result publishes `revenueCents`; lot id accepted only for lien guard, defaulting to `'fish'` | `crop-animal-expansion.ts:513-517,530-535` |
| Settled & durable | Pass | One cash posting, inventory reduced/spliced; `assertStateInvariants` prevents negative stock and duplicate lot ids | `:785-805`; `invariants.ts#assertStateInvariants` |
| Repeatable & economical | Fail (economics) | Grade C gets 0.85 via lot value; grade A premium is capped away; no explicit diversion/rejection path for unsellable fish | `:764-775`; FP-01, FP-02 |

## Full trace

- **Public tool / exact schema.** `sell_fish` generated schema `["action","quantityLb"]`+common (`lotId`/`lot_id` available via common keys); no price argument is accepted by the handler. `input-schema-fallbacks.json`; `crop-animal-expansion.ts:506-537`.
- **Registration / availability predicate.** Single entry order 152; domain `markets`, phase `M/A/E`; no `available`/`prerequisite`; not in `LIVESTOCK_ONLY_TOOLS`, so no livestock gate applies. `registry.ts:485-517`.
- **Handler.** `crop-animal-expansion.ts#sell_fish:511-538`: `lienSaleGuard(applications, requestedLot || 'fish')` (`:514-523`), then `sellFish(state, numberArg(input,'quantityLb',0), clock)` (`:525-529`).
- **Engine mutation.** `sellFish` (`animal-enterprises.ts:741-807`) validates safe-integer positive `quantityLb`, sums all `productId==='fish' && unit==='lb'` lots (`:749-752`), refuses `quantityLb > available` with `INSUFFICIENT_INVENTORY` (`:753-755`), walks lots FIFO (`:759-784`): `perLb = lot.valueCents/lot.quantity` (`:764-767`), `settledPerLb = settledLotPriceCents({quantity:take, valueCents:lot.valueCents, valueCentsPerUnit:perLb, grade:'US No. 1', marketPriceCentsPerUnit:fishProvisionalPrice().centsPerLb}).priceCentsPerUnit` (`:768-774`), accumulates `revenueCents` (`:775`), removes or reduces the lot (`:776-783`). Posts `cash` debit / `livestock_sales` credit (`:785-792`) and re-derives `finance.cashCents` (`:801-804`).
- **Scheduler / Night caller.** None; sale is a synchronous agent-phase action. No season check (stage 6).
- **Persisted state + invariants.** Inventory lots with `id`, `productId:'fish'`, `unit:'lb'`, integer `quantity`, `grade`, `valueCents` (`animal-enterprises.ts:636-645`); global invariant hub checks id uniqueness and non-negative safe-integer quantities (`invariants.ts#assertStateInvariants`), which is the double-sale guard — a sold-out lot is spliced, so a second sale of the same quantity is refused by `INSUFFICIENT_INVENTORY`.
- **Observation / alert.** `get_fish_pond_status` and pond alerts disclose harvest readiness but no fish-lot grade view or unsellable-lot notice exists; `get_inventory`-style reads are generic. No explicit "nothing can be sold" diversion tool.
- **Ledger / NAV settlement.** `postLedgerEntry` at `:785` is the only cash posting for fish; cash is derived from the ledger, not caller-supplied. `settledLotPriceCents` (`market-sale-paths.ts:108-181`) is the single price authority: returned price = `min(lot value/unit, gradeAdjustedMarketPrice)` with `applyCounterpartyTerms` (`:122-136`) neutral because no counterparty/penalty inputs are passed.
- **Exact source symbols / evidence class.** `source-verified`: `animal-enterprises.ts#sellFish:741-807` (hardcoded grade at `:772`), `market-sale-paths.ts#settledLotPriceCents:108-181`, `#GRADE_DISCOUNTS:22-23`; `crop-animal-expansion.ts:503-539`. `committed-artifact`: `lat.md/enterprise-economics.md#Chains and sale paths` states sale paths resolve settled lot value and ignore caller prices; `lat.md/v6-remediation.md#Fish price catalog authority`. `runtime-probed: none`.

## Grade transmission arithmetic (FP-02)

Harvest books `valueCents/lb = 180 × multiplier`: A=198, B=180, C=153 (`animal-enterprises.ts:615-619`; `FISH_GRADE_MULTIPLIER:77-81`). At sale, `gradeAdjustedMarketPrice = qualityAdjustedPriceCents(180,'US No. 1') = 180` (`market-sale-paths.ts:22-23,60-69,118-121`). `min(198,180)=180` for A (premium lost); `min(180,180)=180` for B; `min(153,180)=153` for C (discount retained). The lot's own `grade` field is never read by `sellFish` — a High finding because the advertised 1.1 A multiplier cannot reach cash.

## Unsellable / low-grade path

Grade C sells at the 0.85 multiplier through the same `sell_fish` handler; there is no rejection/diversion branch and no hard stop that produces zero cash other than `INSUFFICIENT_INVENTORY`. No dead-fish or contaminated-fish lot can be created by the shipped handlers, so no cash-mint path was found (source-verified); the explicit dead-fish receivable rejection asked for in the prompt is absent (FP-04).

## Stage-specific findings

- **FP-02 (High)** — pass `lot.grade` into `settledLotPriceCents` (and use a fish-grade multiplier consistent with `FISH_GRADE_MULTIPLIER`) so A premium and C discount both settle.
- **FP-01 (Critical)** — even a correct A grade cannot make the enterprise profitable under the current price/cost constants.
