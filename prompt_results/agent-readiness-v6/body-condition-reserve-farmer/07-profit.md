# 66 Stage 7 — Profit (watched vs neglected vs frozen vs under-fed)

## Evidence matrix

| Item | Evidence | File:symbol |
|---|---|---|
| Tool/schema | `manage_livestock action=sell`, `cull_livestock`, `manage_livestock action=auction`, `send_to_processing`/processor queue, `sell_product` (livestock-gated) | `tools/livestock/registry-livestock.ts` (sell/cullQuote :2443-2669); `tools/registry/animal-care.ts#cull_livestock:905`; `registry-livestock-depth.ts:261` auction |
| Registration | Livestock-gated entries (01) | as above |
| Handler | Cull/sell price: `defaultCullPriceCentsPerHead({species, avgWeightKg?, conditionScore?})` → `cullValueCents(weight,price,cond)` factor `0.6+((cond−1)/4)×0.4`; then cull-class curve + `procedureAdjustedSaleCents` (procedure history multiplier). Auction: `auctionBookValueCentsPerHead` catalog meat price×weight×0.74 × **different** condition factor `0.85+((cond−1)/4)×0.3` × genetics adj. Calf quote: defaultCull with condition + grade multiplier | `engine/livestock-breeding.ts#cullValueCents:88`, `#defaultCullPriceCentsPerHead:146`; `registry-livestock.ts:2453-2484,2596-2648`; `registry-livestock-depth.ts:134-177`; `engine/livestock-processing.ts:1061-1098` |
| Mutation | Sale/cull/auction remove head via `removeHeadAndValue` proportional value (conserved), record movement, post cash proceeds net of commission/yardage/shrink (`cullSettlementCents`), gates (`livestockSaleGate`: withdrawal/quarantine/standstill/clinical/deadstock) before any cash | `engine/livestock-sale-gate.ts` (gate), `engine/livestock-processing.ts#cullSettlementCents:589` |
| Night caller | Production/mortality nightly (05); condition persists into sale pricing | `livestock-tick.ts#advanceHerdForTick` |
| State | `herd.conditionScore` persisted by tick (02) — the input all settlement outlets read when present | as above |
| Observation | `get_herd_status` condition/trend; observation cull slice `readQuoteCentsPerHead` **does** pass conditionScore (`observe-views.ts:1048-1056`); read-only `get_cull_quote`/`get_auction_quote` (livestock) **do not** (BC-03 residual) | `tools/registry/quotes.ts:440-444,571-573` |
| Ledger/NAV | Sale proceeds balanced cash postings; herd NAV scaled by surviving head × health/condition vs opening (zone-observability :336-338, symbol-verified); inventory feed value at nominal anchor until consumed | `engine/scoring.ts` herd bucket via lat |
| Evidence class | source-verified | — |
| Gate verdict | **Partial — BC-03 residual (quotes + factor divergence)** | below |

**BC-03 precise status (re-audited):** the prompt note "no body-condition
factor reaches cull value" is **no longer true for settlement outlets** —
`cull_livestock` (`animal-care.ts:997-1005`), `manage_livestock sell`
(`registry-livestock.ts:2596-2604`), `cullQuoteForHerd` (`:2453-2461`),
auction book value (`depth:165-168`), calf quote (`processing:1071-1084`)
and observation cull slice all pass `herd.conditionScore` (defaulting to
health-derived/3 only when the herd field is unset). What remains open:
1. `get_cull_quote` (`quotes.ts:440`) calls
   `defaultCullPriceCentsPerHead({speciesId, avgWeightKg, priceCentsPerKg})`
   — herd is in scope (`herd?.id` in data) but conditionScore omitted → default 3.
2. Livestock `get_auction_quote` (`quotes.ts:571-573`) passes species only →
   default weight/price/condition 3, herd-independent.
3. Auction condition factor (0.85–1.15) ≠ cull factor (0.6–1.0): same thin
   herd prices proportionally higher at auction than cull pen for condition
   reasons alone, undisclosed.

## Strategy comparison (source-derived)

- **Watched vs neglected:** watched = sufficiency 1 → drift +, no shortage
  mortality, full production, cull at condition factor up to 1.0.
  Neglected = drift −, mortality debt accumulates, production scaled by
  min-sufficiency, cull factor down to 0.6. Direction is unambiguous in-code.
- **Frozen:** availability 0 at ≤−15°C unheated → waterSufficiency 0 →
  fastest deterioration (water −0.35 drift, +0.035 mortality term).
- **Under-fed:** slower (feed −0.25 / +0.02 terms); winter forage top-up
  (06) can auto-cover hay/silage species shortfalls once/year.

## Gates

- **Exposed: Partial** (quotes misstate condition pricing).
- **Reachable/Executed/Effective: Pass** for watched-vs-neglected mechanics.
- **Observable: Partial** (BC-02 tiers + quote parity).
- **Settled/durable: Pass** — conserved head/value removal, balanced proceeds.
- **Repeatable/economical: Not verifiable** — no 365-day watched-vs-neglected
  persona run probed; mechanics prove direction, not profit magnitude.
  **Economic viability: not established.**

Finding → **66-M4 (BC-03 residual)**.
