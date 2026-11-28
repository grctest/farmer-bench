# Stage 5 — Maintenance — futures-margin-liquidation farmer

**Status: DEFECT — call threshold is right-sized but the P&L basis is spot, not the stored mark.**

## What works
- `futuresMaintenanceFloorCents` (`engine/market-system.ts:968-977`) computes `notional × 6% × standingFactor`, where a poor broker standing widens the floor so reputation cannot defer a call. (**source-verified**)
- `enforceFuturesMaintenance` (`:980-1032`) compares `equity = marginCents + unrealized` to that floor, force-closes below it, posts `futuresSettlementEntries`, resyncs cash, removes the position and emits `MARGIN_LIQUIDATION`. (**source-verified**)
- Probe: `futuresSettlementEntries(800,-1200)` → margin credit 800, marketing debit 1200, accounts_payable credit 400 (balanced). (**runtime-probed**)

## Broken / missing
- The equity uses a fresh spot `marketPrice` mark (`:988-994`), not the persisted deferred mark from stage 4. For a deferred position the call can trigger on spot P&L while the agent watched a different unrealized number. (**source-verified**)
- The displayed `marginCallRisk` uses yet another floor (entry × 6%, no standing) — stage 1. (**source-verified**)

## Fix
- Use one mark for all three purposes (persist in `markFuturesToMarket`, read in enforcement and observation) and call `futuresMaintenanceFloorCents` in observation too.

## Evidence
- `engine/market-system.ts#enforceFuturesMaintenance`, `#futuresMaintenanceFloorCents`, `#futuresSettlementEntries`; `engine/observe-views.ts#buildSalesObservationSlices`.
