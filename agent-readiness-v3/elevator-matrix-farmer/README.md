# The elevator-matrix farmer — agentic readiness audit (v3, fresh)

## Scope

This folder audits one narrow strategy: a harvest-delivery optimizer whose entire edge is the elevator matrix — ranking haul destinations, booking delivery slots, and managing grade and moisture dockage to maximise delivered cash price. The question is whether that grain-logistics tech tree works end-to-end through the **public tool surface** over a 365-day season. Forward contracting, hedging, processing, direct marketing, home life, and succession are out of scope except where a delivery decision touches them.

This is a genuine re-analysis of the **current** tree. There is no v1 or v2 folder for this scenario, so every finding was re-derived from the shipped source and fixed-seed (`1`) dispatcher probes.

## Method

- Read every non-test `lat.md/*.md` doc plus root `README.md` (excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`), with special attention to `lat.md/marketing-channels#Marketing channels#Elevator and freight`, `lat.md/crop-operations#Crop operations#Hauling and storage`, `lat.md/events-markets#Markets and risks#Markets and prices`, `lat.md/community-welfare#Community and welfare#Counterparty reputation`, `lat.md/tool-catalog`, `lat.md/tool-domains`, `lat.md/tools`, and `lat.md/agent-readiness`.
- Skimmed the closest related re-analysis (`agent-readiness-v2/identity-preserved-contract-grain-farmer`) for cross-persona context only; no findings were copied.
- Adopted a seed-1 agent using `createRun` → `createSession` → `invokeTool` (Bun at `/workspace/.tools/bun`). Probes: orientation reads, profit levers, slot booking/cap, haul work-order creation and activation, scheduler completion, `settle_elevator` grade/moisture/dockage/queue/inspection math, `sell_spot` destination/reputation/missed-window behaviour. No live model provider was used.
- Verified every claim against current source: `src/farmbench/engine/elevator.ts`, `market-sale-paths.ts`, `markets.ts`, `market-system.ts`, `reputation.ts`, `observe.ts`, `crop-haul.ts`, `state/invariants.ts`, `src/farmbench/tools/registry/logistics.ts`, `markets.ts`, `observe.ts`, `foundation.ts`, and `input-schema-fallbacks.*`. "Probe" means reproduced through the dispatcher on seed 1; "code-read" means confirmed by source inspection. All cited line numbers were checked against the current files.

## FRESH bottom line

The **settlement arithmetic is real and now pays to cash**, but the **destination-optimizer story is not live**. `settle_elevator` genuinely prices grade (`US No. 1` 460c/bu vs `US No. 3` 437c/bu vs wet `sample` 391c/bu), charges moisture shrink and drying, applies cracked/bin-mixing/inspection dockage, posts queue idle cost, and prints a line-item ticket; caller price marks are ignored. Harvest/quality plumbing that reaches cash is intact after the post-v2 remediation passes.

What breaks **now**, on seed 1:

1. **CRITICAL: the real elevator route crashes the run.** Completing a `haul_load` work order mints `L-<order>-ELEV` with `storageStructureId: 'elevator'` (`src/farmbench/engine/crop-haul.ts:64-69`), but the canonical opening has no structure with that id, so the next tick throws `TypeError: inventory lot L-WO-001-ELEV references missing storage elevator` (`src/farmbench/engine/state/invariants.ts:404-408`). Probe: `schedule_delivery` OK → `haul_load` OK → `activate_work_order` OK → day advance throws. `settle_elevator` requires exactly that hauled lot (`logistics.ts:556`), so its live path is unreachable without an injected structure. The shipped scripted driver avoids this by booking via `sell_spot(scheduleHaul:true)` and never calling `haul_load`, which is why the suite stays green.
2. **The haul order is `proposed` and needs a manual activation** the tool never advertises (`logistics.ts:376`, `registry-work-orders.ts:1376`); without `activate_work_order` the lot never moves and settlement returns `NOT_AT_ELEVATOR`.
3. **Destination choice is cosmetic for realized price.** `sell_spot` prices `elevator`, `processor`, and `feed_mill` identically (probe: 460c/bu each), and `settle_elevator` has no destination input at all. Ranked `netRevenueCents` from `rankHaulDestinations` never reaches the cash posting.
4. **Delivery enforcement is off on the canonical seed-1 run** (`configId: 'standard'`, no `state.elevator`; `market-system.ts:53-64`), so the whole ranking/booking/queue/standing branch is skipped unless the caller passes `enforceDelivery: true` — with no observation hint.
5. **A missed delivery window only writes a number.** Standing drops 70 → 64 and a notice posts, but price and net revenue are unchanged (probe), because `sell_spot`/`settle_elevator` never read `counterpartyStanding` for pricing and `reputationTermsMultiplier` has no live caller.
6. **Reputation is half-wired.** It moves the `sell_spot` quote (0 → 437c, 100 → 483c) but the settled-lot floor erases the discount when the lot carries book value (rep 0 still nets 458,850c), and `settle_elevator` ignores reputation entirely.
7. **No profitability floor.** Seed 1 reference is −5,634,594c (`docs/reference/scripted-year-baseline.json:20`); no elevator-matrix driver/persona exists to reward smart haul choice.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| F-01 | Critical | NEW (open) | `haul_load` completion writes a lot referencing missing storage `elevator`; next tick throws and the run dies. |
| F-02 | High | NEW (open) | `haul_load` creates a `proposed` work order requiring an unadvertised `activate_work_order`; otherwise no elevator lot. |
| F-03 | High | NEW (open) | Ranked destination choice never changes realized price; `settle_elevator` has no destination input. |
| F-04 | High | NEW (open) | Delivery enforcement defaults off on seed 1, bypassing booking/queue/ranking unless caller opts in. |
| F-05 | High | NEW (open) | Delivery-window misses lower standing but do not change price/net revenue on the grain path. |
| F-06 | Medium | NEW (open) | Reputation discount canceled by settled-lot floor; `settle_elevator` ignores reputation; terms multiplier dead. |
| F-07 | Medium | NEW (open) | No read-only pre-truck preview of ranked destinations, queue waits, or dockage; `get_elevator_slots` is NPC arena data. |
| F-08 | Medium | NEW (open) | `selectElevatorBuyer`, `elevatorSettlementCents`, `gradeDiscountTableCents` published but dead; handling fee duplicated. |
| F-09 | Medium | NEW (open) | Queue idle cost is driven by leftover farm overbooking, not shared/NPC queue state. |
| F-10 | High | still-open | No profitable fixed-seed year and no elevator-matrix driver/profitability floor. |
| F-11 | — | FIXED (verified) | Grade/moisture/dockage settlement reaches cash with an anti-mint caller-price guard and a visible ticket. |
| F-12 | — | FIXED (verified) | Fallback schemas expose `inspect`/`quantityBu`/`dest`/`deliveryDay`/`bushels`; slot cap enforced with `SLOT_FULL`. |
| F-13 | — | FIXED (verified) | Inspection defect reveal is seeded, opt-in, and can only downgrade. |

## Document map

- [stage-1-orientation.md](stage-1-orientation.md) — graded lots, `get_profit_levers`, observation, orientation reads.
- [stage-2-destination-ranking.md](stage-2-destination-ranking.md) — freight, handling, buyer ranking, price effect.
- [stage-3-slot-booking.md](stage-3-slot-booking.md) — `schedule_delivery`, daily cap, queue wait/cost, haul work orders.
- [stage-4-settlement.md](stage-4-settlement.md) — settlement ticket, grade discount, moisture disposition, inspection defects.
- [stage-5-reputation.md](stage-5-reputation.md) — price/terms multipliers, sale/default recording, standing vs reputation.
- [stage-6-missed-windows.md](stage-6-missed-windows.md) — missed delivery windows and penalties.
- [stage-7-profit.md](stage-7-profit.md) — fixed-seed 365-day economics and whether destination choice pays.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes.

## Severity legend

- **Critical** — crashes a run or makes the persona's core action unreachable.
- **High** — blocks or badly misleads a competent agent trying to run a profitable delivery-optimized farm.
- **Medium** — degraded information, dead code, or comparability; a workaround may exist.
- **FIXED** — re-derived against current code and verified working (probe and/or source cited).
- **Status:** `NEW` = first found in this v3 audit and still open; `still-open` = known cross-persona gap needing external data or a product decision; `FIXED` = verified resolved/working now.
