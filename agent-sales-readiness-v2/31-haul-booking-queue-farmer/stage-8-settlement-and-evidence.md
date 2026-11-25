# Stage 8 — Settlement and evidence

The agent wants proof that a fixed-seed 365-day year lands the slot-constrained value in cash, receivables, NAV or buyer standing. **Partly ready:** the mechanics settle real cash when explicitly invoked, but the committed reference year never books, hauls or settles a slot, and the published prose numbers do not match the JSON artifact.

## What works

- `settle_elevator`'s lot path prices from engine state (`marketPrice`, `settledLotPriceCents`), ignores caller `priceCentsPerBu`/`basisCentsPerBu`/`premiumCentsPerBu` and reports them in `ignoredArgs` (`src/farmbench/tools/registry/logistics.ts:885-887,1307-1311`); `sellSpotLot` decrements inventory and posts balanced cash entries (`:1169-1182`). [[lat.md/finance#Ledger]]
- Dockage, drying, shrink, grade mixing, queue idle and reputation are reconciled into `settlementTicket` and terminal cash (`:1046-1249`), and cash/debt/receivables feed NAV in `src/farmbench/engine/scoring.ts`.
- The reference artifact (`docs/reference/scripted-year-baseline.json`) shows a completed 365-day year for seeds 1–3 with profitCents −470,673 / +883,993 / +1,511,275 and bidirectionally checked `profitable` flags. [[lat.md/validity-evidence#Baselines]]

## What is broken or missing for an AI agent

- **F-01:** `src/farmbench/runner/scripted.ts` calls `sell_spot` with `scheduleHaul:true` (`:721-725,1019-1024,1093-1098,1117-1122`) but never `schedule_delivery`, `haul_load` or `settle_elevator`; the JSON's `mechanicScenarios` list contains `pulse_grain_sale` and eleven others, none for haul/booking/queue. There is no season-level NAV evidence for this persona.
- **F-03:** the no-lot calculator branch (`logistics.ts:811-821`) returns a caller-authored `settlementCents` with `calculator:true` and no state change — a notice-only seam that can be mistaken for a sale.
- **F-07:** `README.md:3` and [[lat.md/validity-evidence#Baselines]] quote −478,835 / +945,707 / +1,469,650 whereas the committed JSON records −470,673 / +883,993 / +1,511,275.

## How to fix

1. Add a delivery-enabled seed-1 driver that calls `schedule_delivery → haul_load → activate_work_order → settle_elevator`, commit its cash/receivable/NAV/standing delta as a `mechanicScenarios` row, and add a counterfactual asserting NAV changes when slots/queue bind. [[lat.md/validity#Publication gates]]
2. Relabel the no-lot calculator as `PREVIEW_ONLY` and test that it leaves cash and ledger unchanged.
3. Regenerate the prose baseline numbers from the JSON artifact (or regenerate the artifact) and enforce agreement in `scripts/check-reference-year.ts`.

## Evidence

Source-verified: `logistics.ts:811-821,885-887,1046-1249,1307-1311`; `scripted.ts:721-725,1019-1024,1093-1098,1117-1122`; `docs/reference/scripted-year-baseline.json` (attempts, `mechanicScenarios`); `README.md:3`; [[lat.md/validity-evidence#Baselines]]. Fixed-seed probe unavailable (F-09), so no runtime NAV delta was captured. [[lat.md/agent-readiness#Sales and valuation prompts]]
