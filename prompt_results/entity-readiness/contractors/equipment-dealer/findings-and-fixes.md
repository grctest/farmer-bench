# Findings and fixes — Equipment dealer

All findings below are **source-verified** against the current `src/` tree;
arithmetic implications are labeled **source-derived**. No runtime success is
claimed, and no dispatcher probe was executed. Severity: Critical (core-loop
blocker/state corruption/harness crash/money mint), High (advertised capability
dead/materially misleading/economically exploitable/major compliance gap),
Medium (partial mechanic/hidden state/material agent friction), Low (localized
schema/document/helper drift).

| ID | Severity | Stages | Finding |
|---|---|---|---|
| H-1 | High | 2, 6 | No `src/farmbench/engine/quote.ts#equipmentDealerQuote` exists; there is no single caller-proof quote authority |
| M-2 | Medium | 6 | Advertised 800 bps / 365-day equipment loan does not exist; dealer_financing is 1,050-1,400 bps / 1,095 days |
| M-3 | Medium | 7 | Seller conflict is a hard new/used branch, not a graded bias draw |

## H-1 — No `src/farmbench/engine/quote.ts#equipmentDealerQuote` exists; there is no single caller-proof quote authority (High)

**Evidence (source-verified).** `ls src/farmbench/engine/quote.ts` reports no such file and no `equipmentDealerQuote` symbol exists anywhere in `src/`. Pricing is split across `src/farmbench/engine/equipment-advice.ts#dealerEquipmentRecommendation` (new/used recommendation), `src/farmbench/engine/machinery.ts#dealerRepairQuoteCents` (repair quote), `#AUCTION_RELIST_COST_CENTS` (relist fee) and `src/farmbench/engine/credit.ts#creditRateBps` (financing). No module unifies them behind one entry point that could reject caller-supplied amounts.

**Fix (exact file/symbol).** Create `src/farmbench/engine/quote.ts` exporting `equipmentDealerQuote(state, catalog, input)` that composes the four existing authorities from state, returns a single structured quote (new/used price, repair, relist fee, financing rate/term) and ignores caller price/rate keys; call it from `info-advice.ts#get_advice`, `machinery.ts#buy_machine` and the repair/auction tools.

**Positive regression scenario.** All dealer-facing tools report identical, state-derived prices; a forged `priceCents`/`rateBps` argument is echoed in `ignoredArgs` and never changes cash.

**Negative regression scenario.** A catalog-less call returns a typed unavailable code rather than a zero-price quote, and no existing dealer price path is duplicated.

## M-2 — Advertised 800 bps / 365-day equipment loan does not exist; dealer_financing is 1,050-1,400 bps / 1,095 days (Medium)

**Evidence (source-verified).** `src/farmbench/engine/credit.ts#CREDIT_PRODUCT_TERM_DAYS` sets `dealer_financing: 1095` (line 647). `creditRatePct` returns `primePct + creditRateSpreadPct(rating)` (`credit.ts:187-204`) with `DEFAULT_PRIME_PCT = 8.0` (`:685`) and spreads A 2.5 / B 4.0 / C 6.0 (`:70-75`), yielding 1,050/1,200/1,400 bps. `guaranteePricingCents` is unrelated. No 800 bps or 365-day equipment-loan product exists in code or `catalog/data/finance/finance.json`.

**Fix (exact file/symbol).** Either add a dedicated `equipment_loan_800` credit product with `termDays: 365` and a fixed 800 bps quote in `src/farmbench/engine/credit.ts#CREDIT_PRODUCT_TERM_DAYS#creditRatePct` (with catalog row in `finance.json`), or correct `lat.md/information-programs.md`, `lat.md/enterprise-economics.md` and the prompt to cite `dealer_financing` at prime+rating spread / 1,095 days.

**Positive regression scenario.** A financed `buy_machine` shows exactly the published bps and term, and interest postings match the quote.

**Negative regression scenario.** A caller-supplied `rateBps`/`termDays` is ignored and cannot create a cheaper loan.

## M-3 — Seller conflict is a hard new/used branch, not a graded bias draw (Medium)

**Evidence (source-verified).** `src/farmbench/engine/equipment-advice.ts#dealerEquipmentRecommendation` sets `preferredNew = bias > 0.15 && accuracy >= 0.6` (line 47), which is always true for `equipment_dealer` (bias 0.20, accuracy 0.65 in `info-network.ts:105-112`). The bias therefore only chooses among new machines by quality index; it never produces a used recommendation for a biased source, so 'sells what it recommends' is a deterministic class choice rather than a draw shaped by 0.20.

**Fix (exact file/symbol).** In `src/farmbench/engine/equipment-advice.ts#dealerEquipmentRecommendation`, make `preferredNew` a seeded probability (e.g. `uniform(seed,'dealer',...) < bias * quality`) and keep `quality` as the index into the chosen stock list so a low accuracy/high bias sometimes recommends used equipment.

**Positive regression scenario.** Across a fixed seed set, the biased dealer sometimes recommends used stock while a no-conflict source with the same accuracy does not.

**Negative regression scenario.** The recommendation still resolves to a real catalog id, matches `buy_machine` and never mints a machine or discount.

## Absent or stale symbols noted

- `src/farmbench/engine/quote.ts` and `equipmentDealerQuote` do not exist (H-1).
- `dealerEquipmentRecommendation`, `dealerRepairQuoteCents`, `AUCTION_RELIST_COST_CENTS`, `USED_MACHINE_CONDITION`, `equipmentLeadTimeDays`, `resolveFactoryOptions` all exist with live callers.
- `COUNTERPARTY` has no `dealer` key and `counterpartyKind` has no dealer branch; standing-neutrality is a product decision, not a missing wiring.
