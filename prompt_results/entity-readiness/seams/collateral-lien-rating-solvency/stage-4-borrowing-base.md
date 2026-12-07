# Stage 4 - Borrowing base

Verdict: **partially functional**.

Pledged collateral raises the operating-line ceiling at draw time, but the
credit rating does not size the draw, and the standing band does not
distinguish C/D from B.

## Evidence matrix

| Item | Value |
| --- | --- |
| Draw handler | `borrow_operating_line` -> `borrowOperatingLine` `src/farmbench/engine/finance.ts:273` |
| Headroom check | `pledgedCollateralHeadroomCents(deriveCollateralFunds(state))` `finance.ts:281-289` |
| Hard cap | `debt + amount <= operatingLineCents + headroom` |
| Rating in this path | none |
| Lender band | `lenderStandingBand` `lender.ts:1167`; `operatingLineLimit` `lender.ts:378` |
| Band table | `LENDER_BAND_TERMS` `lender.ts:360` (RESTRICTED only on breach or incomplete package) |
| Term credit | `request_credit` does use rating (`finance-credit.ts:292-316`) |
| Evidence class | source-verified |

## Trace

- `borrowOperatingLine` reads state-derived collateral and adds its 60%
  advance to the ceiling (`finance.ts:281-288`). A caller cannot pass a value.
- `lenderStandingBand` returns `RESTRICTED` only for open breaches, `WATCH`
  for an incomplete package, else `STRONG` for A/B and `STABLE` for C/D
  (`lender.ts:1175-1178`). A downgrade B->C or C->D changes nothing in the
  band, so the operating-line limit and spread are unchanged.
- `borrowOperatingLine` never reads `creditRatingFromApplications`, so a
  downgraded farm can draw up to the full line plus pledge headroom.

This is why the stage is partial: pledge and rating are not combined as the
prompt requires. Recorded as CLS-01 and CLS-02.
