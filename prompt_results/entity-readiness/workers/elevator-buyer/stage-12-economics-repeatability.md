# Stage 12 — Economics, invariants and repeatability

Scope: reconcile a fixed-seed 365-day run through handling/dock/shrink/grade/freight/standing into ledger/NAV/invariants; repeatability; separate technical vs economic result.

## Evidence matrix

| Item | Evidence (source-verified unless labelled) |
|---|---|
| Public tool / action / schema | `schedule_delivery`, `haul_load`, `settle_elevator`, `sell_spot`, `get_elevator_matrix`, `get_reputation`, `open_negotiation`/`settle_negotiated_sale`; schemas as documented in stages 1–11. |
| Registration / availability | No duplicates (`registry.ts:432-441`); phase gates `M/A/E` for logistics, `E` for `sell_spot`, `*` for reads. |
| Handler | All economic terms derived from state: market price (`markets.ts#marketPrice`), grade (`market-sale-paths.ts#GRADE_DISCOUNTS`), standing (`buyer-standing.ts#getBuyerStanding`), freight (`elevator.ts#freightCostCents`), queue idle (`elevator.ts#queueIdleCostCents`), handling (`crop-haul.ts:39-40`). Caller price/basis/premium ignored (`logistics.ts:1038-1041,1437-1442`). |
| Engine mutation | `sellSpotLot` posts `cash`/`crop_sales` and consumes the lot (`markets.ts:654-777`); dockage/idle post balanced entries (`logistics.ts:1322-1363`); handling posts `storage`/`cash` (`crop-haul.ts:42-50`); reputation +1/+2 per sale (`reputation.ts:154-161`). |
| Scheduler / Night caller | `runTick` (`tick.ts:80-106`) runs 16 systems in canonical order including `scheduler`, `markets`, `competitors`, `finance`, `scoring`, `observation`; 1,460 ticks/year. Night finance settles cash/obligations (`finance-system.ts`). |
| Persisted state + invariants | `state.ledger`, `state.finance.cashCents`, `state.inventory`, `state.reputation`, `state.scheduled`, `state.negotiation`; `assertLedgerBalanced` (`ledger.ts#assertLedgerBalanced`), `assertStateInvariants` (`invariants.ts:89`). |
| Observation / alert | Sales slice (`observe-views.ts:352-407`), elevator slice (`:895-916`), alerts (`observe-alerts.ts`), 14-day cash runway and payable wall (`tools.md:19-24`). |
| Ledger / NAV settlement | `scoreFarmRun` (`scoring.ts:813`) sums cash (`:508`), inventory (`:452-460`), receivables (`:488`) and applies haircuts (`scoring.ts:657-693`). |
| Exact source symbols | `tick.ts#runTick` (80), `#CANONICAL_SYSTEM_ORDER` (26); `scoring.ts#scoreFarmRun` (813), `#collectRawSums` (447); `ledger.ts#postLedgerEntry` (132); `invariants.ts#assertStateInvariants` (89); `negotiatedSalePriceWithinBand` (`negotiation.ts:58`). |
| Evidence class | source-verified + **committed-artifact** for baseline economics (`README.md:3`, `CHANGELOG.md:5,9`, `docs/reference/scripted-year-baseline.json`). No runtime-probed claim. |

## Full trace

`TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → dispatcher validation/normalization → `invokeTool` → elevator handlers mutate state → engine helpers price and post → scheduler/Night runs the 16-system order → observation projects the new state → `postLedgerEntry` posts balanced entries → `scoreFarmRun` aggregates NAV → `assertStateInvariants` runs at each tick and persistence boundary.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | All economic levers reachable via public tools. |
| Reachable | Pass | Booking → haul → settle is reachable in interactive phases. |
| Executed | Pass | Synchronous mutations and Night systems run. |
| Effective | Pass | Every deduction reaches cash/inventory; source-only cannot prove realized profit. |
| Observable + recoverable | **Partial** | Ticket/receipt not persisted or reconciled (`EB-02`); observation standing mismatch (`EB-06`). |
| Settled + durable | **Partial** | Ledger/cash post once per sale and survive ticks; ticket dedup absent (`EB-02`). |
| Repeatable + economical | **Partial (technical)** / **Not verifiable (economic)** | A second sale cycle is source-supported (lot consumed, standing persisted, slots available next day). Profitability is seed-dependent: committed artifact records seed 3 profitable and seeds 1–2 unprofitable; no entity-specific re-probe authorised. |

Stage verdict: **Partially functional**; economic viability **not verifiable** from this source-only audit.
