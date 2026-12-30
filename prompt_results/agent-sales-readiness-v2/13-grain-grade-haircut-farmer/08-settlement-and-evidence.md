# 08 — Settlement and evidence

## Question

Does a fixed-seed 365-day year show the grade value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## What the docs promise

- [[scoring#NAV and outcomes]]: the end-of-year score is net asset value.
- [[enterprise-economics#Chains and sale paths]]: the grade-adjusted quote is the payable price, and IP/malting/grade premiums reach cash rather than only NAV.
- [[marketing-channels#Marketing channels#Elevator and freight]]: settlement tickets reconcile to posted cash; a missed delivery docks buyer standing.

## Fixed-seed runtime evidence (`--seed 1`)

### Grade → cash is real

Probe `bun /tmp/grade-probe.ts quote` sells the same 1,000 bu corn lot at four grades on day 1:

- US No. 1: 460,000c gross, cash delta **458,850c**
- US No. 2: 451,000c gross, cash delta **449,872c**
- sample: 391,000c gross, cash delta **390,022c**
- high moisture: 376,331c gross, cash delta **375,382c**

The 9,000c difference between US No. 1 and US No. 2 is the 2% haircut (`460 × 2% × 1,000`), landing directly in cash. Friction scales with the proceeds (1,150c for US No. 1 vs 1,128c for US No. 2).

### Settlement settlement/cash reconciliation

Probe `ticket`: for all four grades the `settle_elevator` ticket net equals the posted cash delta, and `settlementCashReconciliation` in [elevator.ts:1159](/workspace/farmer-bench/src/farmbench/engine/elevator.ts:1159) passes (no `SETTLEMENT_RECONCILIATION_FAILED`). The grade is re-derived from the lot (`effectiveGradeForLot`) and the quote is engine-derived.

### Receivables

Source-verified: forward delivery in [marketing-contracts.ts:1415](/workspace/farmer-bench/src/farmbench/engine/marketing-contracts.ts:1415) computes `qualityAdjustedPriceCents(reputationBasePrice, lot.grade)` and calls `sellSpotLot(..., 'receivables')` for deferred-pay contracts. The grade haircut reaches receivables through the same helper; no separate dispatch probe was run for this branch.

### Storage aging and year-scale persistence

Probe `bun /tmp/short-year-probe.ts`:

- 16 engine ticks (4 days, spatial grid disabled, `validate:false`) ran in **44 s** (~2.75 s/tick). The lot retained US No. 1 and shrank from 1,000 to 988 bu.
- `advanceStoredCropQuality` at day 61 re-graded the lot to **US No. 2** (969 bu); at day 121 to **US No. 3** (950 bu).
- Settling the 4-day run: 988 bu at 471c → ticket `gross 465,348`, cash delta **465,348c**.

### 365-day full loop — attempted and blocked

- `runScriptedFarmYear('1')` and a full 1,460-tick `endPhase` loop were attempted. Measured cost was **~2.75 s per engine tick** (16 ticks = 44 s) and **~5 s per dispatcher phase** (8 phases = 33 s). A 1,460-tick year is **≈67 minutes** even without dispatcher overhead (~2h through `invokeTool`), so the probe was aborted.
- The seed-1 evidence above therefore covers a complete grade→price→cash loop at day 1, 4-day persistence, and 60/120-day aging, but **not** a full 365-day harvested-and-settled season.

### Buyer standing / NAV

- `recordBuyerSale` is called on every spot/elevator sale; `get_observation` `sales.buyerTerms` is pruned by the 900-char budget in the budgeted observation (probe `POST_SALE`: `buyerTerms: null`).
- Buyer standing is driven by buyer interaction and delivery-window misses; the grade haircut itself does not change standing. The probe did not observe a 365-day standing drift because the full year was blocked.
- NAV delta was not captured in the short probe because the session snapshot does not compute NAV until an observation tick; the cash delta is the measured value flow.

## What works

- Grade-dependent value is not cosmetic: it lands in cash, changes by the exact canonical haircut in the engine quote, is persisted on the lot, ages over storage, and settles through the reconcile-guarded ticket.
- The sale path is anti-mint: caller prices do not move cash.

## What is broken or missing for an agent

- Full-year evidence is unavailable in this run due to per-tick cost (blocker, not a code defect).
- Pre-sale preview and ticket lines misstate the haircut (see [04-buyer-quote.md](04-buyer-quote.md), [05-settlement-ticket.md](05-settlement-ticket.md)).
- Buyer terms are not visible in the budgeted observation, so the agent must call `get_market_standing`.

## Fixes

- Keep the settlement authority and ticket aligned (see [05-settlement-ticket.md](05-settlement-ticket.md)).
- Make `get_elevator_matrix` grade-aware (see [04-buyer-quote.md](04-buyer-quote.md)).
- For an automated 365-day audit, precompute/skip the spatial grid and avoid dispatcher observation rebuilds, or expose a fast reference-year runner path that does not validate every night.

## Status

- Evidence class: `runtime-probed` (day-1 sale, ticket, 4-day run, storage aging) + `source-verified` (receivables) + **blocked** (full 365-day dispatcher season).
- Outcome: **mechanic is real and lands in cash; full-year season proof is blocked by simulation cost.**

