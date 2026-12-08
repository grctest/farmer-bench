# Verification - 30

## Fixed evidence setup

- Seed: 42. Ruleset: current. Scenario: "standard diversified farm". Horizon: 365 days.
- No harness run. Runtime behaviour **not re-probed**.

## Verified (source-verified)

- `settle_elevator` is one registered tool (logistics order 54) and reaches cash.
- `buildSettlementTicket` is called by the settle handler with real lot fields (logistics.ts:1942).
- Ticket net is reconciled to the ledger cash delta and fails closed on variance (1944-1967).
- `inspectionDefectReveal` is consumed by a real grade downgrade and a ticket dockage line (1683-1705, 1834, 1939).
- `gradeDiscountFromPriceCents` is on the live settlement path (1839, 1067).
- Bin mixing changes the effective grade (1694).
- Caller `priceCentsPerBu` is ignored/echoed (1548, 2050).

## Not verified

- Mycotoxin dockage to cash (source shows it is absent; E30-4).
- End-to-end 365-day cash/NAV.

## Queries used

- `buildSettlementTicket|elevatorSettlementCents|inspectionDefectReveal|elevatorQueueThroughput` in elevator.ts
- `gradeDiscountFromPriceCents` across src
- `inspect` in logistics.ts
- `deliveryEnforcement|applyDeliveryWindowMisses` (cross-checked while reading)

## Evidence-class summary

- source-verified: 10.
- committed-artifact: 2 (authority-map legacy note; README baseline).
- runtime-probed: 0.

## Verdict

Overall **Partially functional**. Technical: ticket and most deductions settle correctly. Economic: mycotoxin dockage advertised but not charged; bin mixing double-counted.

## Enhancement pass

Re-read all six report documents, the source prompt (prompts/sales-prompts/30-elevator-settlement-ticket-farmer.md) and the named design docs (lat.md/events-markets.md, lat.md/enterprise-economics.md, lat.md/compliance-trade.md), then re-derived each finding from current source with read/grep only.

### Re-verified against current source

- `settle_elevator` registry/description: logistics.ts:1367-1375.
- Haul prerequisite and replay/lien gates: logistics.ts:1397-1500.
- Caller price ignored: logistics.ts:1543-1551, echoed 2049-2053.
- Mycotoxin risk/suspect and echo: logistics.ts:1673-1678, 2074-2076.
- Ticket input and cash adjustment: logistics.ts:1858-1859, 1880-1903, 1930-1941.
- Ticket builder and reconciliation: logistics.ts:1942-1967; [[src/farmbench/engine/elevator.ts#buildSettlementTicket]] elevator.ts:916-1015 (mycotoxin line 936).
- Bin-mixing grade step and dockage: logistics.ts:1694, 1709-1749, 1775-1779.
- Inspection reveal: [[src/farmbench/engine/elevator.ts#inspectionDefectReveal]] elevator.ts:775-833.
- `gradeDiscountFromPriceCents`: market-sale-paths.ts:385; callers logistics.ts:1839, elevator.ts:1067.
- `elevatorSettlementCents`: elevator.ts:298-313; no internal caller (only public re-exports engine-markets.ts:38, public/engine.ts:474, and authority-map.ts:38-43).

### Corrections / invalidations

- None. All four findings still reproduce at the cited symbols; no severity changed.

### Added

- None. No additional defect in this area met the evidence standard.

### Could not re-verify

- Day-365 cash/NAV and the actual ticket-vs-cash result at runtime. No harness run; runtime not re-probed. Fixed setup for a future probe: seed 42, current ruleset, "standard diversified farm", 365 days.

### Queries used in this pass (grep/read)

- `mycotoxinDockage` across src/farmbench
- `elevatorSettlementCents` across src
- `gradeDiscountFromPriceCents\(` across src
- full read of logistics.ts:1355-2260 and elevator.ts:760-1074

### Evidence-class summary (enhancement pass)

- source-verified: 10 re-checked claims.
- committed-artifact: 1 (authority-map legacy classification).
- runtime-probed: 0.
