# Findings and fixes - 30

Severity counts: **Critical 0, High 1, Medium 1, Low 2.**

Enhanced counts unchanged: **Critical 0, High 1, Medium 1, Low 2.** Dispositions: 4 confirmed, 0 corrected, 0 invalidated, 0 new.

Summary: the ticket path is real and reconciles to cash. Inspection and mixing downgrades reach settlement. One advertised deduction (mycotoxin) is never charged, mixing is double-penalized, and one published calculator is legacy.

## E30-4 - Advertised mycotoxin dockage is never charged (High)

- **Evidence class:** source-verified.
- **Where:** `settle_elevator` [[src/farmbench/tools/registry/logistics.ts#logisticsToolEntries]] description line 1375; risk computed 1673-1678 (`suspect`); echoed 2074-2076; ticket input 1930-1941 omits `mycotoxinDockageCents`; cash adjustment 1858-1859 uses only `crackedDockage + mixingDockage + inspectionDockage`.
- **Why it matters:** the tool advertises "applies drying, shrink, grade and mycotoxin dockage". A wet/suspect lot is priced as if clean; the only mycotoxin consequence is a readout. This is materially misleading and economically exploitable (sell suspect grain at full price).
- **Exact fix:** compute `mycotoxinDockageCents` from the mycotoxin risk index (e.g. `Math.round(settlement.paidQuantityBu * price * mycotoxinRiskDockageShare(risk))`), add it to `extraDockageCents` and to the ticket's `mycotoxinDockageCents`, and keep it inside the existing `Math.min(extraDockageCents, sale.revenueCents)` guard so reconciliation still holds.
- **Positive regression:** a lot with high `mycotoxinRiskIndex` settles for less cash and the ticket shows a `mycotoxin_dockage` line; `netCents == cashDelta`.
- **Negative regression:** a dry, low-risk No. 1 lot gets zero mycotoxin dockage and is unchanged.

Re-verified: logistics.ts:1375 (description), 1673-1678 (risk/suspect), 2074-2076 (echo), 1930-1941 (ticket input omits the field), 1858-1859 and 1880-1903 (cash adjustment); [[src/farmbench/engine/elevator.ts#buildSettlementTicket]] already supports a `mycotoxin_dockage` line at elevator.ts:936, so the fix needs no ticket change. (source-verified)

## E30-3 - Bin mixing is penalized twice (Medium)

- **Evidence class:** source-verified.
- **Where:** grade downgrade `binGradeAfterMixing` at logistics.ts:1694 affecting `settledPricing` (1709-1749) plus separate `binMixingDockageCents` (1775-1779) posted as a cash adjustment (1880-1903).
- **Why it matters:** one moisture-spread cause reduces the price through the grade and again through a named dockage line, over-penalizing and making the ticket hard to reconcile against the documented rule.
- **Exact fix:** decide the authority. Either drop the `binMixingDockageCents` cash adjustment (the grade step already prices it) or skip the `binGradeAfterMixing` grade step and keep the explicit dockage. Document the chosen one in [[lat.md/marketing-channels.md]].
- **Positive regression:** a mixed bin's total deduction equals exactly one of (grade haircut) or (mixing dockage), and the ticket line matches cash.
- **Negative regression:** a single-lot bin (spread 0) has no mixing deduction and unchanged grade.

Re-verified: `binGradeAfterMixing` call logistics.ts:1694 feeds `effectiveGrade` into `settledPricing` 1709-1749; `binMixingDockageCents` 1775-1779 feeds `extraDockageCents` 1858-1859 and the cash posting 1880-1903. (source-verified)

## E30-1 - `inspect` flag does not gate the inspection draw (Low)

- **Evidence class:** source-verified.
- **Where:** description logistics.ts:1375 vs code 1683 (unconditional) and 2053 (`inspect` echoed as ignored).
- **Why it matters:** an agent passing `inspect=false` still gets a possible downgrade; an agent relying on `inspect=true` to trigger it is misled. `quote_elevator_inspection` (2201) already states inspection always runs.
- **Exact fix:** change the description at 1375 to "incoming inspection always runs; `inspect=true` only surfaces the inspection detail in the result" (matching 2085), or gate the draw on `input.inspect === true`. Prefer the description fix for consistency with the read tool.
- **Positive regression:** the description and the `quote_elevator_inspection` description agree, and the reveal still runs at settlement.
- **Negative regression:** no change to the seeded draw sequence (same grade for the same seed/day/lot).

Re-verified: the reveal runs unconditionally at logistics.ts:1683-1692; `inspect` is echoed as ignored at 2053 and only widens the returned `inspectionDefect` detail at 2085; the description at 1375 still promises that `inspect=true` adds the reveal. (source-verified)

## E30-2 - `elevatorSettlementCents` has no live caller (Low)

- **Evidence class:** source-verified.
- **Where:** [[src/farmbench/engine/elevator.ts#elevatorSettlementCents]] (298-313); only public export engine-markets.ts:38 and api-manifest.json:526; [[src/farmbench/validity/authority-map.ts]] line 42 documents it as a legacy calculator.
- **Why it matters:** a published helper that the live path does not use can drift from `buildSettlementTicket` inputs even though the ticket overload delegates correctly today.
- **Exact fix:** keep it as a documented public calculator (no behaviour change) and add a unit test asserting `elevatorSettlementCents(input) === buildSettlementTicket(input).netCents` for a representative input, so it cannot drift; or deprecate the numeric overload.
- **Positive regression:** the equivalence test passes for a ticket with shrink, drying, grade and dockage.
- **Negative regression:** the numeric legacy overload still returns its historical formula for callers that pass raw numbers.

Re-verified: `elevatorSettlementCents` (elevator.ts:298-313) has no internal caller - grep finds only the public re-exports (engine-markets.ts:38, public/engine.ts:474) and the authority-map entry (authority-map.ts:38-43, rationale at 42). (source-verified)

## Non-finding: gradeDiscountFromPriceCents

The prompt suspected `gradeDiscountFromPriceCents` was uncalled. It is live at logistics.ts:1839 and elevator.ts:1067. Recorded as a stale premise.

## Enhancement pass summary

- E30-4: **Confirmed** (High) - mycotoxin is advertised, computed and echoed but never charged; the ticket line exists and is unused.
- E30-3: **Confirmed** (Medium) - bin mixing hits grade and dockage.
- E30-1: **Confirmed** (Low) - `inspect` does not gate the seeded reveal.
- E30-2: **Confirmed** (Low) - published calculator has no internal caller and is documented as legacy.
- Non-finding (gradeDiscountFromPriceCents): **Confirmed stale premise** - live at logistics.ts:1839 and elevator.ts:1067.
- Counts: 4 confirmed / 0 corrected / 0 invalidated / 0 new.
