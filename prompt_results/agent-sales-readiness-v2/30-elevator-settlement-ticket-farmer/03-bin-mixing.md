# 03 — Bin mixing

**Stage question:** does mixing lots with different qualities change the ticket grade or price, or is it cosmetic?

## Evidence class

- Source: `source-verified`
- Runtime: `runtime-probed` (`run/probe-elevator-loop.ts`, `--seed 1`)

## Live-caller chain

`settle_elevator` resolves bin provenance before grading
(`logistics.ts:1804-1837`): it finds every inventory lot sharing the same
`originStructureId ?? storageStructureId`, takes the maximum moisture spread,
rounds it to 0.1 pt, and calls `binGradeAfterMixing`
(`src/farmbench/engine/elevator.ts:807`). The result is assigned to
`effectiveGrade` (`logistics.ts:1871`) and flows into
`settledLotPriceCents` (`logistics.ts:1898`), the canonical grade haircut
(`gradeDiscountFromPriceCents`, `logistics.ts:2027`) and the ticket.

`binMixingDockageCents` (`elevator.ts:326`) is **not** called by any tool; the
`SettlementTicketInput.mixingDockageCents` field is never populated by
`settle_elevator`, so no `bin_mixing_dockage` ticket line is ever produced.
The observation preview `elevatorDockagePreview` (`observe-views-slices.ts:742`)
still computes and publishes a `binMixingDockagePct`, which is therefore a
preview of a dockage the live ticket does not charge as its own line.

## Runtime probe (seed 1)

```json
"binMixing": {
  "control": {"grade": "US No. 1", "price": 460, "cashDelta": 460000},
  "mixed":   {"grade": "sample", "price": 391, "cashDelta": 391000,
              "spread": 10, "gradeDiscountCents": 69000,
              "ticketLines": [
                {"label": "gross", "amountCents": 460000},
                {"label": "grade_discount", "amountCents": -69000}
              ]}
}
```

A second lot sharing `originStructureId: "BIN-X"` at 24 % moisture (10-point
spread) took the settled grade from US No. 1 to `sample` and cut cash by
69,000 c (15 % of gross). `moistureSpreadPts` and the grade change are reported
in the result.

## Verdict

**Live, not cosmetic — but the dockage helper is dead.** Bin mixing changes the
grade the elevator pays and the price per bushel. What it does **not** do is
call the published `binMixingDockageCents` helper or emit a bin-mixing dockage
line; the effect is entirely through the grade ladder.

## Fixes

- Either wire `binMixingDockageCents` into the live ticket: compute
  `mixingDockage = binMixingDockageCents(paidQuantityBu, marketPriceCents,
  moistureSpreadPts)` in `settle_elevator` and pass `mixingDockageCents` into
  `buildSettlementTicket` (and post the adjustment like the cracked/inspection
  dockage), or delete the unused helper and stop advertising
  `binMixingDockagePct` in `elevatorDockagePreview`.
- Keep the preview formula in sync with whichever authority is chosen: today it
  describes `bin_mixing_dockage` (spread > 2 → 4 % per point, capped 25 %) while
  the settlement applies a grade step (`binGradeAfterMixing`).

