# Stage 4 — Dust-fire loss

**Question:** does a fire truly destroy or smoke-damage grain (`BIN_DUST_FIRE_LOSS_THRESHOLD`, `_SHARE`)?

## What works

- `recordBinEntry` (`src/farmbench/engine/bin-entry.ts:173-261`) applies a real, allowed-entry-only consequence when `dustFireRiskIndex > BIN_DUST_FIRE_LOSS_THRESHOLD` (60): it debits `valueCents` by `BIN_DUST_FIRE_LOSS_SHARE = 0.1` (`:35,217`), removes `BIN_DUST_FIRE_QUANTITY_LOSS_SHARE = 0.02` of bushels (`:37,218-221`), sets `grade: 'smoke_damaged'` (`:241`), and posts a balanced `losses`/`inventory` ledger entry plus a `BIN_DUST_FIRE_LOSS` notice (`:223-259`). The old "no bushels removed" finding is fixed.
- `GRADE_DISCOUNTS.smoke_damaged = 0.35` (`src/farmbench/engine/market-sale-paths.ts:34`) and `GRADE_MULTIPLIERS` is now derived from that table (`:209-217`), so the smoke grade is priced consistently across product and lot sale paths.

## What is broken / missing for an agent

- The loss is uncalibrated and unreconciled: a 10% book-value cut plus a 35% sale haircut plus a 2% quantity cut can triple-count the same event, with no reconciliation object showing realised cash. There is no dust-fire incident in `INCIDENT_PLAYBOOKS` and no seeded loss stream — the event is pure state/status logic.
- `BIN_DUST_FIRE_LOSS` is not in `NOTICE_TOOL_BY_CODE` (`observe-alerts.ts:1408-1435`), so the notice carries no enabling tool for the agent to investigate or prevent a repeat.
- The 2% bushel loss and 10% value cut are fixed constants; magnitude does not scale with how far above 60 the risk index is.

## How to fix

Choose one authoritative dust-fire dock (e.g. the grade haircut) and reconcile the 10% book cut into it; scale quantity/value loss with the risk index above the threshold; add a `BIN_DUST_FIRE_LOSS: 'get_bin_safety_status'` mapping and a bounded seeded dust-fire incident so the event is auditable.

**Docs:** `lat.md/environmental-systems.md#Worker safety`, `lat.md/compliance-trade.md#Chain audit and verification`.
