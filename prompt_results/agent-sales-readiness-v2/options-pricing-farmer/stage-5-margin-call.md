# Stage 5 — Margin call — options-pricing farmer

**Status: WORKS — short calls post real cash once per shortfall.**

## What works
- `optionMarginCents` (`engine/options.ts:185-198`) charges shorts `strike × qty × margin_pct` (published 15–18% band); longs post none. `OPTION_MAINTENANCE_MARGIN_RATE = 0.2` (`:335`) is set above posted margin so an adverse move can trigger a call. (**source-verified**)
- `optionMarginCallCents` (`:489-509`) computes `max(0, underlying × qty × maintenancePct − marginCents)`. Probe: short 10 units at 700c, 750c posted, 20% maintenance → 650c. (**runtime-probed**)
- `postOptionMarginCalls` (`engine/market-system.ts:1575-1633`) posts a balanced `margin` debit / `cash` credit from the engine close, records the call in `position.marginCents` so it charges once, and emits `OPTION_MARGIN_CALL`. (**source-verified**)

## Broken / missing
- No functional gap. `settle_option` releases margin via `optionSettlementCashFlowCents` with a real `cash` debit / `margin` credit (`advanced-systems.ts:946-964`). (**source-verified**)

## Fix
- Preserve; keep the maintenance rate above the posted-margin band so calls remain reachable.

## Evidence
- `engine/options.ts#optionMarginCents`, `#OPTION_MAINTENANCE_MARGIN_RATE`, `#optionMarginCallCents`; `engine/market-system.ts#postOptionMarginCalls`; `engine/market-system.ts#createMarketSystem` night wiring.
