# Stage 6 — Production and sale

**Question:** Can the solo farmer reach a sellable crop or animal lot through public tools and settle cash/receivable, inventory reduction and NAV with all gates and rejection recovery?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| Crop work-order completion mints graded lots | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` line 2633 | source-verified | Pass |
| Crop product redirect from `sell_product` | `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor` line 22 | source-verified | Pass |
| Livestock sale gate shared across outlets | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` line 274 | source-verified | Pass |
| Engine-authoritative settlement prices | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` line 205 | source-verified | Pass |
| Balanced cash/receivable postings | `src/farmbench/engine/ledger.ts#postLedgerEntry` line 141 | source-verified | Pass |
| Owner-only work can complete without delegated hands | `engine/scheduler/capacity.ts#ownerHoursForState` line 370; `runScheduler` binds owner as operator | source-verified | Pass |

## Trace

- **Public path:** order inputs → `plant_field`/`buy_livestock` → `activate_work_order` with owner operator → `runScheduler` (tick) → `harvest_field`/`collect` → `sell_spot`/`sell_product` → cash/receivable.
- **Handler:** crop and livestock handlers as in the crops-only and chicken/cow audits; no delegation tool is used.
- **Engine mutation:** graded lot mint, inventory decrement, ledger posting, buyer standing.
- **Observation:** `get_inventory`, `get_nav_breakdown`, sale result with `ignoredArgs`.
- **Ledger/NAV:** cash from `finance.cashCents` recomputed from ledger; lot value removed from inventory and added to cash/receivable.
- **Recovery:** rejection codes carry enabling tools (e.g. `NEEDS_INPUT_DELIVERY`, `STORAGE_FULL`, gate refusals).

## What works

A no-hire producer uses the same production and sale machinery as a crewed farm; capacity is the only difference. All sale outlets use engine-derived prices and the shared gate, so a solo agent cannot mint cash by caller labels. Rejections are specific and non-destructive.

## What is broken or missing

Owner hours are the binding constraint: a large crop plan may exceed `ownerHoursForState` even when machines are idle, and no tool computes a feasible plan size from available hours. The observation's `crewHint` suggests hiring as the obvious remedy, which is out of persona; a solo agent must instead shrink the plan. No runtime probe verified that a full sellable path completes before an injury or round-budget limit.

## Fix

Add `maxFeasibleAcres` / `maxFeasibleHead` to `get_action_capacity` derived from owner hours and machine slots, and label `crewHint` as optional advice (stage 1 fix).

## Regression scenarios

- **Positive:** a small grain plot planted by the owner is harvested and sold through `sell_spot` with one cash posting.
- **Negative:** a plan requiring more owner hours than available returns a specific capacity code with `enablingTool: reduce_scope` rather than silently queueing forever.
