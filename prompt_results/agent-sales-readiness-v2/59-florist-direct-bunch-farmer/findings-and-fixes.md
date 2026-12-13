# Findings and fixes - florist-direct-bunch farmer (prompt 59)

Severity: high = value flow wrong/unreachable; medium = reachable but mis-accounted; low = polish/consistency. Source-only run; runtime not re-probed. Every finding names a file/symbol pair and its live-caller chain; no fixed-seed observed result is claimed.

Counts: **1 high, 2 medium, 2 low, 1 informational.**

## High

### F1 - A named `lotId` bypasses the accepted-grade gate

- Evidence: `src/farmbench/tools/registry/market-channels.ts:660-675` filters only `eligibleLots` with `gradeAccepted`, then `const lot = requestedLot ?? eligibleLots[0]`. `requestedLot` comes from `matchingLots`/inventory filtered by product, unit and quantity but **not** grade (`:592-615`). `directSaleEffectiveGrade` (`:164-200`) and `channelAcceptsGrade` (`engine/direct-channels.ts:63-73`) are the grade authorities.
- Impact: a cull or off-grade flower bunch can enter `florist_direct` by lot id. It takes the grade haircut, but still gets the +18% florist premium instead of the cull channel's -60%, so the accepted-grade list is not authoritative. Exactly the forged-grade case the lens expects to be rejected.
- Fix: refuse unless `gradeAccepted(requestedLot)` after resolution, with `GRADE_NOT_ACCEPTED`, `enablingTool: 'sell_direct'`, and no cash/inventory/standing change.

## Medium

### F2 - Bunching labour is cash-only and the hourly rate is a provisional literal

- Evidence: `engine/direct-channels.ts:12` (`DIRECT_LABOUR_CENTS_PER_HOUR = 1_800`), `:129-144`; cash posting at `market-channels.ts:1239-1288`. No `state.labour` read or crew-hour consumption on the direct path (grep of `market-channels.ts` finds no labour-pool gate), while field work orders require an operator.
- Impact: 2,400 bunches/day x 2 min = 80 labour hours/day can be paid with cash and no workers; the $18/h rate is not tied to the payroll wage authority.
- Fix: consume crew hours (or cap daily bunches by available labour hours) and derive the hourly rate from the payroll table.

### F3 - Livestock direct sales do not scale the premium by standing

- Evidence: `market-channels.ts:1025-1035` computes `channelRevenue = baseRevenue * (1 + channelPremiumPct(premium)/100)` without `directPremiumPct(headline, standing)`, unlike the flower/grain path at `:1189` (`directSalePriceCents`).
- Impact: two quote authorities for the same channel premium; for livestock products standing never changes the realized premium.
- Fix: use `directSalePriceCents`/`directPremiumPct` in the livestock branch too.

## Low

### F4 - The florist channel's delivery slot is not enforced

- Evidence: `markets.json:105` (`delivery_slots: ["morning"]`), but `sell_direct` is `phase: 'M/A/E'` (`market-channels.ts:465-470`) and never checks the slot; logistics alone reads slots (`tools/registry/logistics.ts:249-260`, `:669-680`).
- Fix: refuse sales outside the channel's delivery slots (`DELIVERY_SLOT_MISMATCH` with the next slot).

### F5 - Caller price/grade labels are ignored rather than rejected

- Evidence: `market-channels.ts:915-925` echoes `FINISHED_GOOD_PRICE_ARGS`, `IGNORED_SALE_PRICE_ARGS`, `grade`, `gradeId` as `ignoredArgs`.
- Impact: no value leak, but a forged caller price returns `OK` instead of a validation error.
- Fix: closed argument schema or `VALIDATION_ERROR` for price/grade keys (keep `ignoredArgs` for read-only echoes).

## Informational

- **F6 - Florist contact id is a grain contact.** `markets.json:111` sets `buyer_contact_id: "elevator-staff"` on `florist_direct`. `getBuyerStanding` is keyed by channel id here, so nothing is misattributed today, but the catalog field is misleading; add a florist contact id.
