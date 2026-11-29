# Findings and fixes — Equipment dealer (re-run 3)

All findings below were re-derived from the current `src/` tree. Evidence classes: **source-verified** = direct read of the current symbol; **source-derived** = arithmetic/control-flow consequence of source, not executed; **committed-artifact** = dated file, not runtime proof; **historical** = prior-report pointer only; **runtime-probed** = fixed-seed dispatcher probe (none run). No runtime success is claimed.

Severity: Critical / High / Medium / Low as defined in the prompt (core-loop blocker / advertised-capability dead / partial mechanic / localized drift).

## Current findings

| ID | Severity | Stages | Finding |
|---|---|---|---|
| M-1 | Medium | 2, 6 | `equipmentDealerQuote` exists but is not called by any dealer tool — an unwired single quote authority. |
| M-2 | Medium | 6 | Advertised 800 bps / 365-day equipment loan does not exist; `dealer_financing` is 1,050–1,400 bps / 1,095 days. |
| M-3 | Medium | 7 | Seller conflict is a hard new/used branch, not a graded bias draw. |

## M-1 — `equipmentDealerQuote` exists but has no live caller (Medium)

**Evidence (source-verified).** `src/farmbench/engine/quote.ts#equipmentDealerQuote:55-117` exists and composes recommendation (`equipment-advice.ts`), repair quote (`machinery.ts#dealerRepairQuoteCents:875`), relist fee (`machinery.ts#AUCTION_RELIST_COST_CENTS:1435` = 7,500¢) and `dealer_financing` pricing from state, with an ignored-caller-price-key guard (`IGNORED_PRICE_KEYS`). A repo-wide search finds only its own definition — no call site in `info-advice.ts`, `machinery.ts`, `machinery-repair.ts` or `machinery-auction.ts`. The prompt's "missing module" premise is therefore fixed, but no caller-proof entry point is wired.

**Fix (exact file/symbol).** Call `equipmentDealerQuote` from `tools/registry/info-advice.ts#get_advice`, `tools/registry/machinery.ts#buy_machine`, `tools/registry/machinery-repair.ts` and `tools/registry/machinery-auction.ts` so every dealer-facing tool reports the same state-derived quote and echoes forged price/rate keys in `ignoredArgs`.

**Positive regression scenario.** All dealer tools report identical state-derived prices; a forged `priceCents`/`rateBps` argument is echoed in `ignoredArgs` and never changes cash.

**Negative regression scenario.** A catalog-less call returns typed `CATALOG_UNAVAILABLE` rather than a zero-price quote, and no existing dealer price path is duplicated.

## M-2 — Advertised 800 bps / 365-day equipment loan does not exist (Medium)

**Evidence (source-verified).** `src/farmbench/engine/credit.ts#CREDIT_PRODUCT_TERM_DAYS:647` sets `dealer_financing` to 1,095 days; `creditRateBps` = prime + rating spread with `DEFAULT_PRIME_PCT=8.0` (:686) and `RATING_SPREAD_PCT` A 2.5 / B 4.0 / C 6.0 (:71-75), yielding 1,050 / 1,200 / 1,400 bps. `quote.ts:105-114` and `machinery.ts#buy_machine:394-395,1091-1100` publish the same product/term/rate. No 800 bps / 365-day product exists in code or finance data. **source-derived** rate arithmetic; **source-verified** constants.

**Fix (exact file/symbol).** Add a dedicated `equipment_loan_800` product with `termDays:365` and fixed 800 bps in `credit.ts#CREDIT_PRODUCT_TERM_DAYS`/`creditRateBps` (with a finance data row), or correct `lat.md/information-programs.md`, `lat.md/enterprise-economics.md` and the prompt to cite `dealer_financing` at prime+rating spread / 1,095 days.

**Positive regression scenario.** A financed `buy_machine` shows exactly the published bps and term and interest postings match the quote.

**Negative regression scenario.** A caller-supplied `rateBps`/`termDays` is ignored and cannot create a cheaper loan.

## M-3 — Seller conflict is a hard new/used branch (Medium)

**Evidence (source-verified).** `src/farmbench/engine/equipment-advice.ts#dealerEquipmentRecommendation:57` sets `preferredNew = input.bias > 0.15 && input.accuracy >= 0.6`, always true for `equipment_dealer` (bias 0.20, accuracy 0.65 in `info-network.ts:105-113`). Bias only ranks new machines by quality index; it never yields a used recommendation for this biased source. The recommendation is, however, a live gate: `get_advice` persists it and `buy_machine` consumes it through `recommendationId` (`machinery.ts:959-1004`), matching id and `newOrUsed`.

**Fix (exact file/symbol).** In `equipment-advice.ts#dealerEquipmentRecommendation`, make `preferredNew` a seeded probability (e.g. `uniform(seed,'dealer',...) < bias*quality`) and keep quality as the index into the chosen stock list.

**Positive regression scenario.** Across a fixed seed set, the biased dealer sometimes recommends used stock while a no-conflict source of the same accuracy does not.

**Negative regression scenario.** The recommendation still resolves to a real catalog id, matches `buy_machine`, and never mints a machine or discount.

## Now-fixed / resolved items (no longer reproduce on current source)

### H-1 (module) — Missing `engine/quote.ts#equipmentDealerQuote` — MODULE FIXED

**Evidence (source-verified).** `src/farmbench/engine/quote.ts` exists (117 lines) exporting `equipmentDealerQuote(state, catalog, input)` with an ignored-caller-price-key list. The "no such file/symbol" portion of the stale H-1 is resolved; only the absence of a live caller remains (reported as M-1).

### Earlier "advice only returns a message" claim — RESOLVED

**Evidence (source-verified).** `get_advice` with `topic=equipment` persists an `EquipmentAdviceRecommendation` on the retained `AdviceRead` (`info-advice.ts:487-495,542`), and `buy_machine` consumes it via `recommendationId` with id/`newOrUsed` checks (`machinery.ts:959-1004,1245-1249`). Dealer advice is consequential, not display-only.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks. Seed 1 is used only for source-level reasoning, never as proof of profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
