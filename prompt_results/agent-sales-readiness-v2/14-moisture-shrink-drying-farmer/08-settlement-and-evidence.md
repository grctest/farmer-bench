# Stage 8 — Settlement and evidence

**Question:** does a fixed-seed 365-day year show the value landing in cash,
receivables, NAV or buyer standing, or is the mechanic cosmetic?

## What the source shows

- Both routes post to the ledger and update `finance.cashCents`: the elevator
  ticket net (cash debit, crop_sales credit) and the dryer fuel/service charges.
- Shrink is reflected in the paid quantity and therefore the posted amount;
  drying is a named deduction.
- The moisture estimate is deterministic per seed (calibrated drydown reads the
  seeded weather), so a fixed seed reproduces the choice.
- No committed `--seed 1` artifact compares dry-versus-wet proceeds; no targeted
  probe was run here.

## Verdict

**Not cosmetic.** Money moves on both paths. Evidence gap: no artifact proves
the better route under a fixed seed, and the preview discount is not the
settled discount (F1).

## Evidence

Source-verified: `tools/registry/logistics.ts` (`settle_elevator`),
`engine/elevator.ts#buildSettlementTicket`, `engine/drying.ts#dryGrainLot`.
Committed-artifact: `lat.md/crop-operations.md` "Hauling and storage".
Runtime-probed: none.
