# Findings and fixes — elevator settlement ticket farmer

All findings are **source-verified**; no runtime probe was completed in this audit. Severity: medium where an agent's recomputation can disagree with posted cash, low for published-but-unused helpers and doc/diagnostic drift.

## F-01 — Canonical grade-discount helper is reported, not the deducted amount — Medium

`gradeDiscountFromPriceCents` (`src/farmbench/engine/market-sale-paths.ts:145-151`) is live at `tools/registry/logistics.ts:1735-1739` but only populates `canonicalGradeHaircutCents` (`:1964`). The posted ticket line uses `gradeHaircutCents` computed at `:1748-1753` from `ticketGross - shrink - round(paidQty × priceBeforeCertification)`, where the paid price already embeds the grade haircut, the lot-value cap and reputation terms (`settledLotPriceCents` at `market-sale-paths.ts:205-290`; `applyReputationTermsToSettlement` at `logistics.ts:1662-1665`). The two numbers can differ.
**Fix:** have `buildSettlementTicket` (`elevator.ts:871-935`) derive its grade line from `gradeDiscountFromPriceCents(effectiveGrade, ticketPriceCentsPerBu, quantity)` and settle the paid price from ticket net, or remove `canonicalGradeHaircutCents` from the result so no second number is advertised.

## F-02 — `elevatorSettlementCents` has no internal caller — Low

`engine/elevator.ts:274-289`; the only other occurrences are public re-exports (`public/engine.ts:476`, `public/engine-markets.ts:38`). The numeric overload omits inspection, bin-mixing, mycotoxin and queue lines.
**Fix:** deprecate/delete the numeric overload in the public barrel, or require a `SettlementTicketInput`.

## F-03 — Caller price/basis/premium on `settle_elevator` are silently ignored — Low

`logistics.ts:1466-1468,1951-1956`. Cash is safe, but the agent gets no `INVALID_SALE` signal.
**Fix:** hard-reject these keys when a lot is supplied (consistent with `markets-tool-sell-spot.ts:187-199`), while retaining the no-lot preview calculator.

## F-04 — Reference case does not assert ticket-to-cash equality — Low

`docs/reference/scripted-year-baseline.json:126-143` records `settle_elevator OK` and a cash value flow but no ticket assertion. The in-tool guard (`logistics.ts:1844-1863`) is sound.
**Fix:** extend the seed-1 `grade_moisture_settlement` case with `settlementTicket.netCents` and `ticketLines` assertions.

## F-05 — Inspection quote is expected dockage, not revealed dockage — Low

`quote_elevator_inspection` (`logistics.ts:2076-2144`) returns `expectedDockageCents` (probability × share) and `previewOnly:true`; the actual reveal runs at settlement (`:1601-1610`). This is disclosed (`inspectionRequired:true`, `previewOnly:true`) so no agent should treat it as final.
**Fix:** echo the reveal's `defectRate` in the settlement result (already present at `:1987-1995`) and document the distinction in the tool description.

## Confirmed working (no fix required)

- `inspectionDefectReveal` (`elevator.ts:743-801`) is live at `logistics.ts:1601` and downgrades the grade at `:1613-1623`; its dockage reaches cash at `:1776-1799`.
- `binGradeAfterMixing` (`elevator.ts:816-833`) and `binMixingDockageCents` (`:342-359`) are live at `logistics.ts:1612,1671`.
- `buildSettlementTicket` (`elevator.ts:871-935`) is live at `logistics.ts:1838` with the real lot and fails closed via `settlementCashReconciliation` at `:1847-1863`.
- `settle_elevator` is registered (`logistics.ts:892`, `tools/registry.ts:159`) and settles real cash, receipts and standing.

## Fix order

1. F-01 — remove the second grade-discount number.
2. F-02/F-03 — align the published surface with the live path.
3. F-04/F-05 — strengthen evidence and preview disclosure.
