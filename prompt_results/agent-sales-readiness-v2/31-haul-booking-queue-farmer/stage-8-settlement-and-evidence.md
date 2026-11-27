# Stage 8 — Settlement and evidence

**Status: real cash/freight/standing effects; no dedicated haul reference case.**

`haul_load` posts freight as a `marketing` debit / `cash` credit and recomputes `finance.cashCents` (`tools/registry/logistics.ts:1116-1142`). The grain is held in buyer storage, and `settle_elevator` requires `storageStructureId === 'elevator'` before paying (`logistics.ts:1381-1418`); the ticket then posts cash and records a receipt (`:1764-1907`). Missed windows post an `8c/bu` penalty through the night sweep (`market-system.ts:788-805`). These are cash, inventory and standing mutations — not a notice-only mechanic.

Evidence constraints: `docs/reference/scripted-year-baseline.json` records `pulse_grain_sale` (`:47-74`) and `grade_moisture_settlement` (`:126-143`) but no `schedule_delivery`/`haul_load` scenario, so there is no committed seed-1 proof of a booked-and-hauled sale paying a ticket. The full-season scripted driver is documented as unprofitable on seeds 1–3 (`README.md:3`, baseline `:14-45`).

**Finding (medium, source-verified):** no committed fixed-seed reference asserts a `schedule_delivery → haul_load → settle_elevator` chain with its freight debit, queue idle cost and final ticket net. Fix: add a `haul_booking_settlement` mechanic scenario to the reference-year generator that calls the three tools at seed 1 and asserts `ledgerBalanced`, a negative freight cash delta at haul and a positive `settlementCents` at settlement.

**Probe note:** no fixed-seed dispatcher probe was completed in this audit; no runtime cash delta is claimed.

Live-caller chain: `schedule_delivery` (`:1184`) → `haul_load` (`:897`) → freight ledger (`:1116`) → `settle_elevator` (`:1292`) → ticket (`:1838`) → receipt (`:1870`). Source-verified, not runtime-probed.
