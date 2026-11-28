# Findings and fixes — elevator settlement ticket farmer (current-source re-run)

Severity: medium where an agent's recomputation can disagree with posted cash, low for published-but-unused helpers and weak feedback/evidence. All findings **source-verified** unless labeled. Every claimed gap was re-opened against current `src/`; one item is partially resolved since the earlier sweep.

## Open findings

### F-01 — Canonical grade-discount helper is reported, not the deducted amount — Medium
`gradeDiscountFromPriceCents` (`src/farmbench/engine/market-sale-paths.ts:145-151`) is live at `tools/registry/logistics.ts:1735-1739` but only populates `canonicalGradeHaircutCents` (echoed `:1964`). The ticket line `gradeHaircutCents` is computed at `:1748-1753` from `ticketGross − shrink − round(paidQty × priceBeforeCertification)`, where `priceBeforeCertification` already embeds the grade haircut, lot-value cap and reputation terms (`settledLotPriceCents` `market-sale-paths.ts:205-290`; `logistics.ts:1662-1665`). The numbers can differ.
**Fix:** have `buildSettlementTicket` (`elevator.ts:871-935`) derive its grade line from `gradeDiscountFromPriceCents(effectiveGrade, ticketPriceCentsPerBu, quantity)` and settle the paid price from ticket net, or delete `canonicalGradeHaircutCents` so no second number is advertised.

### F-03 — Caller price/basis/premium on `settle_elevator` are silently ignored — Low
`logistics.ts:1466-1468,1951-1956`. Cash is safe (payable price is `realized.realizedPriceCentsPerBu` at `:1469`), but the agent gets no `INVALID_SALE` signal.
**Fix:** hard-reject these keys when a lot is supplied, consistent with `markets-tool-sell-spot.ts:187-199`, while retaining the no-lot preview calculator.

### F-04 — Reference case does not assert ticket-to-cash equality — Low
`docs/reference/scripted-year-baseline.json` records `grade_moisture_settlement` (seed 1) with `settle_elevator OK` and a cash value flow but no ticket assertion; the in-tool guard (`logistics.ts:1844-1863`) is sound. **committed-artifact.**
**Fix:** extend the seed-1 case with `settlementTicket.netCents` and `ticketLines` assertions.

### F-05 — Inspection quote is expected dockage, not revealed dockage — Low
`quote_elevator_inspection` (`logistics.ts:2079-2143`) returns `expectedDockageCents` (probability × share) with `previewOnly:true`; the actual reveal runs at settlement (`:1601-1610`). It is disclosed (`inspectionRequired:true`, `previewOnly:true`), so no agent should treat it as final.
**Fix:** echo the reveal's `defectRate` in the settlement result (already at `:1987-1995`) and document the distinction in the tool description.

## Partially resolved since the earlier sweep

- **F-02 — `elevatorSettlementCents` has no internal caller — partially fixed.** The object overload now delegates to `buildSettlementTicket(input).netCents` (`engine/elevator.ts:280-282`), so the advertised calculator agrees with the canonical ticket for the same input. Still no internal caller (only public re-exports `public/engine.ts:476`, `public/engine-markets.ts:38`), and the numeric overload (`:283-288`) still omits inspection/bin-mixing/mycotoxin/queue lines. Keep as Low until the numeric overload is removed or gated on `SettlementTicketInput`.

## Confirmed working (no fix required) — all source-verified

- `inspectionDefectReveal` (`elevator.ts:743-801`) live at `logistics.ts:1601` and downgrades the grade at `:1613-1623`; dockage reaches cash at `:1776-1799`.
- `binGradeAfterMixing` (`elevator.ts:816-833`) and `binMixingDockageCents` (`:342-359`) live at `logistics.ts:1612,1671`.
- `buildSettlementTicket` (`elevator.ts:871-935`) live at `logistics.ts:1838` with the real lot and fail-closed reconciliation at `:1847-1863`.
- `settle_elevator` registered (`logistics.ts:1292`, `tools/registry.ts:159`) and posts real cash, receipts and standing.

## Fix order

1. F-01 — remove the second grade-discount number.
2. F-02 (remaining) / F-03 — align the published surface with the live path.
3. F-04 / F-05 — strengthen evidence and preview disclosure.
