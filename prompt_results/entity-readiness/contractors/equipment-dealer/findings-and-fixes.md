# Findings and fixes — Equipment dealer

All findings below were re-derived from current `src/` on this re-run. Evidence labels: **source-verified** (read directly from current source), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No dispatcher probe was run and no runtime success is claimed.

Severity: Critical (core-loop blocker/state corruption/harness crash/money mint), High (advertised capability dead/materially misleading/economically exploitable/major compliance gap), Medium (partial mechanic/hidden state/material agent friction), Low (localized schema/document/helper drift).

## Current findings

| ID | Severity | Stages | Finding |
|---|---|---|---|
| M-1 | Medium | 2, 6 | equipmentDealerQuote now exists but is not called by any dealer tool (unwired authority) |
| M-2 | Medium | 6 | Advertised 800 bps / 365-day equipment loan does not exist; dealer_financing is 1,050-1,400 bps / 1,095 days |
| M-3 | Medium | 7 | Seller conflict is a hard new/used branch, not a graded bias draw |

## M-1 — equipmentDealerQuote now exists but is not called by any dealer tool (unwired authority) (Medium)

**Evidence (source-verified).** `src/farmbench/engine/quote.ts#equipmentDealerQuote:55-117` now exists and composes recommendation, repair quote, relist fee and dealer_financing pricing from state with an `ignoredArgs` price-key guard (file added in commit d65e9624). Repo-wide search finds no caller: the only reference is its own definition. The prompt's missing-module claim is therefore fixed, but there is still no single caller-proof entry point in the live tool path.

**Fix (exact file/symbol).** Call `equipmentDealerQuote` from `tools/registry/info-advice.ts#get_advice`, `machinery.ts#buy_machine` and the repair/auction tools so all dealer-facing tools report the same state-derived quote and echo forged price/rate keys in ignoredArgs.

**Positive regression scenario.** All dealer tools report identical state-derived prices; a forged priceCents/rateBps argument is echoed in ignoredArgs and never changes cash.

**Negative regression scenario.** A catalog-less call returns a typed CATALOG_UNAVAILABLE code rather than a zero-price quote, and no existing dealer price path is duplicated.

## M-2 — Advertised 800 bps / 365-day equipment loan does not exist; dealer_financing is 1,050-1,400 bps / 1,095 days (Medium)

**Evidence (source-verified).** `engine/credit.ts#CREDIT_PRODUCT_TERM_DAYS:647` sets dealer_financing to 1095; `creditRatePct` = primePct + spread with DEFAULT_PRIME_PCT=8.0 (:686) and spreads A 2.5 / B 4.0 / C 6.0 (:70-75), yielding 1,050/1,200/1,400 bps. `quote.ts:105-114` publishes the same product/term. No 800 bps / 365-day product exists in code or finance.json.

**Fix (exact file/symbol).** Add a dedicated equipment_loan_800 product with termDays 365 and fixed 800 bps in `credit.ts#CREDIT_PRODUCT_TERM_DAYS#creditRateBps` (with a finance.json row), or correct lat.md/information-programs.md, lat.md/enterprise-economics.md and the prompt to cite dealer_financing at prime+rating spread / 1,095 days.

**Positive regression scenario.** A financed buy_machine shows exactly the published bps and term and interest postings match the quote.

**Negative regression scenario.** A caller-supplied rateBps/termDays is ignored and cannot create a cheaper loan.

## M-3 — Seller conflict is a hard new/used branch, not a graded bias draw (Medium)

**Evidence (source-verified).** `engine/equipment-advice.ts#dealerEquipmentRecommendation:47` sets `preferredNew = bias > 0.15 && accuracy >= 0.6`, always true for equipment_dealer (bias 0.20, accuracy 0.65 in info-network.ts). Bias only chooses among new machines by quality index; it never yields a used recommendation for a biased source.

**Fix (exact file/symbol).** In `equipment-advice.ts#dealerEquipmentRecommendation`, make preferredNew a seeded probability (e.g. uniform(seed,'dealer',...) < bias*quality) and keep quality as the index into the chosen stock list.

**Positive regression scenario.** Across a fixed seed set, the biased dealer sometimes recommends used stock while a no-conflict source of the same accuracy does not.

**Negative regression scenario.** The recommendation still resolves to a real catalog id, matches buy_machine and never mints a machine or discount.

## Now-fixed items (stale findings resolved in current source)

### H-1 (module) — Missing engine/quote.ts#equipmentDealerQuote — MODULE FIXED

**Evidence (source-verified).** `src/farmbench/engine/quote.ts` now exists (added in commit d65e9624, 117 lines) exporting `equipmentDealerQuote(state, catalog, input)` with an ignored caller-price-key list. The 'no such file/symbol' portion of the stale H-1 is resolved; only the absence of a live caller remains (reported above as the residual M-1).

This stale finding is no longer reported as an open gap; it is retained here as a separately labeled now-fixed item so the re-run is auditable.
