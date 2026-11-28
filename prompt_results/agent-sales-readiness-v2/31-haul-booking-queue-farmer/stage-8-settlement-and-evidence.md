# Stage 8 — Settlement and evidence

Design intent: a fixed-seed year must show value landing in cash/receivables/NAV, not a cosmetic notice.

**Status: real cash/freight/standing effects; no dedicated haul reference case. (source-verified + committed-artifact)**

`haul_load` posts freight as a `marketing` debit / `cash` credit and recomputes `finance.cashCents` (`logistics.ts:1116-1142`). Grain is held in buyer storage, and `settle_elevator` requires the lot at the elevator before paying (`:1381-1418`); the ticket then posts cash and records a receipt (`:1764-1907`). Missed windows post the `8c/bu` penalty at night (`market-system.ts:788-805`). These are real cash, inventory and standing mutations.

Evidence constraint (committed-artifact): `docs/reference/scripted-year-baseline.json` has 12 `mechanicScenarios` — `pulse_grain_sale`, `grade_moisture_settlement`, etc. — but no `schedule_delivery`/`haul_load` scenario. A generic per-lens counterfactual `31-haul-booking-queue-farmer` (seed 3, cash delta) exists but asserts no booking-to-ticket chain.

**Finding (medium, source-verified):** no committed fixed-seed reference asserts `schedule_delivery → haul_load → settle_elevator` with a freight debit, queue idle cost and final ticket net. Fix: add a `haul_booking_settlement` mechanic scenario at seed 1 asserting `ledgerBalanced`, a negative freight cash delta at haul and positive `settlementCents` at settlement.

**Probe note:** no dispatcher run was executed; no runtime cash delta is claimed.

Live chain: `schedule_delivery` (`:1184`) → `haul_load` (`:897`) → freight ledger (`:1116`) → `settle_elevator` (`:1292`) → ticket (`:1838`) → receipt (`:1870`).
