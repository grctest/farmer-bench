# Stage 4 — Shelf life and spoilage

**Verdict: Pass** (Low observability gap PH-A6). All rows `[source-verified]` unless marked `[committed-artifact]`.

## Evidence matrix

| Gate | Status | Evidence / exact symbol | Class |
|---|---|---|---|
| Executed — Night caller runs the postharvest pass | Pass | `labor-system.ts#runNightDomainPasses` calls `advancePostharvestNight(next, clock)` at `:535` | source-verified |
| Effective — ages lots past the 7-day graded shelf life | Pass | `advancePostharvestNight` `postharvest.ts:739-794`; `gradedLotExpired` `value-added-processing.ts:446-453`; stamp `:658` | source-verified |
| Effective — applies 0.6 spoilage share | Pass | `SHELF_LIFE_SPOILAGE_SHARE = 0.6` `value-added-processing.ts:294`; write-down `postharvest.ts:752-757,782-791` | source-verified |
| Settled & durable — cash-neutral loss/inventory write-down, once | Pass | ledger debit `losses` / credit `inventory` `:759-778`; `gradedSpoiled: true` `:789` skips later nights `:744-749` | source-verified |
| Recoverable — disposal posts once-keyed write-off + disposal cost | Pass | `disposeExpiredGradedLot` `:798-871`, `postOnceKeyedLedgerEntry` key `postharvest-expired-disposal:${lotId}` `:824-850`; tool `dispose_expired_finished_good` `value-added-processing.ts:306-325` | source-verified |
| Observable — alert on spoilage with disposal tool | **Partial** | `postharvestAlerts` `observe-alerts.ts:2458-2503` uses `ageDays > shelfLife` `:2490`, one day behind the gate (**PH-A6**) | source-verified |
| Design intent | Pass | `lat.md/crop-operations.md#Specialty post-harvest and protected cultivation` (`:110`), `lat.md/finance-night.md` Night wiring | committed-artifact |

## Complete trace

- **Public tool / action & exact schema:** no daytime tool ages lots; `dispose_expired_finished_good` (order 146.3, domain `markets`, phase `M/A/E`, keys `[action, lotId, lot_id]`, `value-added-processing.ts:306-325`) exposes the recovery action and dispatches by `isGradedLotId(lotId)` to `disposeExpiredGradedLot` (`:317-319`).
- **Registration & availability predicate:** single registration for the disposal tool; Night pass is internal (no registration needed, invoked by the scheduler).
- **Handler:** `dispose` handler reads `lotId`/`lot_id`, calls the engine helper, returns `OK` with `{ lotId, productId, writtenOffCents, disposalCostCents }` or the engine code (`:315-323`).
- **Engine mutation:** `advancePostharvestNight` (`:739-794`): `now = yearIndex*365 + day`; selects unspoiled lots where `gradedLotExpired(graded, now)`; `writeDownCents = Σ (valueCents − round(valueCents*(1−0.6)))`; posts `losses`/`inventory` once; returns state with each expired lot's `valueCents` set to `round(valueCents*0.4)` and `gradedSpoiled: true`. `disposeExpiredGradedLot` (`:798-871`): verifies `isGradedLotId` and expiry, posts once-keyed `losses`/`inventory`/`cash` including `LOT_DISPOSAL_COST_CENTS` (`food-safety.ts`), removes the lot.
- **Scheduler/Night caller:** `labor-system.ts#runNightDomainPasses:533-535` runs `advanceProcessingNight` then `advanceFlowerEnterpriseNight` then `advancePostharvestNight` in canonical order; no second caller.
- **Persisted state & invariants:** `gradedSpoiled`, `gradedAtYearIndex`, `gradedAtDay`, `gradedShelfLifeDays` on the lot (`GradedLotState` `:168-174`); `assertHistoryAndGradedLots` family validates dated graded-lot stamps (`lat.md/invariants.md` `[committed-artifact]`); `tick.ts#runTick:117` asserts invariants after the phase run.
- **Observation / alert:** `get_postharvest_status` marks `spoiled` and sets `enablingTool: 'dispose_expired_finished_good'` (`:188-192`); observation `gradedLots` does the same (`observe-views.ts:5891-5895`); `postharvestAlerts` fires `postharvest:<lot>:shelf_life` with `sell_direct` (pre-spoilage) or `dispose_expired_finished_good` (spoiled) (`observe-alerts.ts:2490-2499`), wired into observation at `observe-views.ts:5075`.
- **Ledger / NAV settlement:** Night write-down is cash-neutral (losses vs inventory) `:759-778`; disposal debits `losses` (writtenOff + disposal cost), credits `inventory` and `cash` (disposal cost), recomputes cash `:858-861`. NAV's inventory bucket falls by the written-down lot value (`scoring.ts:771-775`).
- **Exact source symbol:** `postharvest.ts#advancePostharvestNight`, `#disposeExpiredGradedLot`; `value-added-processing.ts#gradedLotExpired`, `#gradedLotExpiryDay`, `#SHELF_LIFE_SPOILAGE_SHARE`; `observe-alerts.ts#postharvestAlerts`; `labor-system.ts#runNightDomainPasses`.
- **Evidence class:** source-verified (design intent committed-artifact).

**PH-A6 (Low):** at exactly `shelfLife` days the gate blocks the lot but the alert is silent because it uses `>`. Fix/scenarios in [findings-and-fixes.md](findings-and-fixes.md#ph-a6-low--shelf-life-alert-is-one-day-behind-the-saleprocessing-gate).

**PH-01 resolved since prior audit:** the graded expiry gate is now read at spot, elevator/logistics, Night fill and value-added intake, not only direct/community — see [findings-and-fixes.md](findings-and-fixes.md#resolved-since-prior-audit-do-not-re-report-as-open).
