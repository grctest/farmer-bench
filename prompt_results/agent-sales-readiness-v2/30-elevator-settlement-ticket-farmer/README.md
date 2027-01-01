# 30 — The elevator settlement ticket farmer

Sales-readiness audit of
`prompts/sales-prompts/30-elevator-settlement-ticket-farmer.md` against the
current tree, re-derived 2026-12-29 with source verification and fixed-seed
(`--seed 1`) public-dispatcher probes.

## Verdict

**Post-implementation (2026-12-31): every finding in this audit is resolved.**
The ticket-to-cash path is live, reconciled and defect-sensitive; the grain lot
now surfaces in observation together with its dockage flags; the season reaches
a harvest lot with the frost-pocket-appropriate crop and the maintenance gates
repaired; unknown destinations and caller price aliases are rejected; the
matrix preview reconciles to the settlement ticket to the cent; and the
grade-discount/settlement helpers have unambiguous units. See the
"Implementation status (2026-12-31)" table at the end of
[findings-and-fixes.md](findings-and-fixes.md) for the per-finding evidence.

<!-- Original audit verdict (2026-12-29) retained below. -->

**The ticket-to-cash path is live, reconciled and defect-sensitive — but the
observation hides the grain lot and a seed-1 season never produces a harvest
lot.**

- **What works.**
  - `settle_elevator` is registered (`logisticsToolEntries`, order 54), reachable
    through `listTools()` → `invokeTool`, and settles real state (lot consumed,
    ledger posted, `state.elevator.settlements` persisted,
    `reputation.counterparties.elevator` 50 → 52).
  - `buildSettlementTicket` is called by `settle_elevator` with the real lot's
    paid quantity, drying charge, grade haircut, cracked dockage, inspection
    dockage and queue cost (`logistics.ts:2128`).
  - `gradeDiscountFromPriceCents` agrees to the cent with the live ticket
    (9,200 c = 9,200 c; 9,076 c = 9,076 c on a wet lot).
  - `inspectionDefectReveal` fires before grading, downgrades US No. 1 → US
    No. 2 and its 9,076 c dockage reaches cash (−17,066 c vs control).
  - `binGradeAfterMixing` downgrades US No. 1 → `sample` on a 10-point moisture
    spread; cash falls 69,000 c. Not cosmetic.
  - `settlementCents == ticketNetCents == ticketLineSum == cashDelta == 438,912`
    (and 342,231 on the haul → settle loop). The ticket is reconciled to cash
    before persistence (`settlementCashReconciliation`).
  - Caller prices are ignored: `priceCentsPerBu: 99_999` settles at the engine
    quote (460 c/bu) and is echoed in `ignoredArgs`.
  - The full haul loop works through the dispatcher: `schedule_delivery` (OK) →
    `haul_load` (OK, WO-001) → two phase ticks → `L-WO-001-ELEV` received at
    the elevator → `settle_elevator` (OK).
  - `elevatorSettlementCents(inputObject)` equals the live ticket net
    (438,912 c).
  - NAV effect is real and non-minting: cash +438,912 c vs 500,000 c book value
    removed (NAV −61,088 c).

- **Broken / missing.**
  1. **HIGH (F-01)** — `get_observation` never surfaces a real grain lot in
     `sales.saleableLots`: the four default non-grain inventory lots fill
     `SALES_SLICE_LIMIT = 4` before the grain lot and the 900-char budget then
     trims the slice to one row (`L-001`). `buyerTerms` and `buyerStanding`
     are pruned too. Defect/dockage flags (`crackedGrainPct`, `dockagePct`,
     `inspectionRecommended`) are therefore not visible in observation.
  2. **HIGH (F-02)** — a plain 365-day seed-1 season does not produce a harvest
     lot: `harvest_field` queues and activates a work order at day 239 but no
     corn lot exists by day 365, so the elevator ticket loop is unreachable
     from a fresh start (same blocker as the sibling spot-sale audit).
  3. **MEDIUM (F-03)** — `binMixingDockageCents` and the `mixingDockageCents`
     ticket line are dead; `settle_elevator` uses `binGradeAfterMixing` instead,
     while `elevatorDockagePreview` advertises a `binMixingDockagePct` the
     ticket never charges.
  4. **MEDIUM (F-04)** — `get_elevator_matrix` overstates settlement for graded
     lots: 463,000 vs live 447,790 (`coop_contract`) because it skips
     `settledLotPriceCents` / the grade discount and inspection dockage.
  5. **MEDIUM (F-05)** — published helpers with zero live callers:
     `binMixingDockageCents`, `ticketGradeDiscountCents`, `storageCarryVsSpot`,
     `elevatorSettlementWithReputation`, `applyReputationTermsToSettlement`,
     the legacy numeric `elevatorSettlementCents`, `handlingFeeCents`,
     `absoluteCropDay`.
  6. **MEDIUM (F-06)** — `gradeDiscountTableCents` (alias `gradeDiscountCents`)
     returns a rate (`0.02`), not cents.
  7. **LOW (F-07)** — `settle_elevator` accepts an unknown `dest` and settles
     anyway (`dest: "not-a-real-buyer"` → OK).
  8. **LOW (F-08)** — `get_elevator_matrix` rejects `cropId` / `productId` /
     `crop_id` with `VALIDATION_ERROR` even though its description advertises
     crop/quantity input.
  9. **LOW (F-09)** — the legacy numeric `elevatorSettlementCents` disagrees
     with the live ticket when moisture shrink applies (438,924 vs 438,912).
  10. **LOW (F-10)** — `settle_elevator` ignores caller price aliases instead of
      rejecting them with a code (`ignoredArgs`), unlike `sell_spot`'s
      `CALLER_PRICING_IGNORED`; the engine quote is still used.
  11. **INFO (F-11)** — `settle_elevator` is a registry `ToolDefinition`, not an
      exported JS symbol; this is normal (the old static "not exported" finding
      was a false positive).

- **Verdict on the prompt's suspected seam:** the suspicion that
  `elevatorSettlementCents` / `gradeDiscountFromPriceCents` are never called
  and defects/dockage never reach cash is **not confirmed**. They are live on
  the `settle_elevator` path and reconcile to cash.

## Evidence summary

| Check | Result |
|---|---|
| Focus anchors resolved | 10 checked, 0 missing |
| Live caller present | 6 of 7 named settlement helpers; `elevatorSettlementCents` has none |
| Ticket == cash | 438,912 == 438,912; 342,231 == 342,231 |
| Inspection reveal → grade/cash | US No. 1 → US No. 2, −17,066 c |
| Bin mixing → grade/cash | US No. 1 → `sample`, −69,000 c |
| Caller price ignored | yes (460 c/bu, `ignoredArgs`) |
| Haul → settle loop | OK (`L-WO-001-ELEV`, 342,231 c) |
| Season 365 harvest reachable | F-02 (no lot by day 365) |

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [01-orientation.md](01-orientation.md)
- [02-inspection.md](02-inspection.md)
- [03-bin-mixing.md](03-bin-mixing.md)
- [04-grade-discount.md](04-grade-discount.md)
- [05-ticket-build.md](05-ticket-build.md)
- [06-settlement-cents.md](06-settlement-cents.md)
- [07-tool-wiring.md](07-tool-wiring.md)
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md)
- probes: [`run/probe-elevator-loop.ts`](run/probe-elevator-loop.ts),
  [`run/probe-elevator-loop.output.txt`](run/probe-elevator-loop.output.txt),
  [`run/probe-matrix.ts`](run/probe-matrix.ts),
  [`run/probe-matrix.output.txt`](run/probe-matrix.output.txt),
  [`run/probe-season.ts`](run/probe-season.ts),
  [`run/probe-season.output.txt`](run/probe-season.output.txt)

## Method

- Evidence classes: `source-verified` for code/doc claims; `runtime-probed` for
  every numeric claim (`createRun({seed:'1'})` → `createSession` →
  `invokeTool` / `listTools`).
- Every fix is at the file/symbol level in
  [findings-and-fixes.md](findings-and-fixes.md).
- Scope is the elevator-ticket path only; drying physics, mycotoxin sampling and
  forward contracting were touched only where they share the ticket.

