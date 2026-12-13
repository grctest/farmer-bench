# Stage 4 - Night writer

Does the shrink ledger post the loss once and regrade the lot, not merely describe it?

**Verdict: YES for the posting and regrade; the readout does not agree with it.**

## Mutation and posting

`src/farmbench/engine/market-system.ts`, Night pass (lines 610-780):

- `quantity = max(0, lot.quantity - loss - heatingLossBu)` (line 694);
- `valueCents = round(quantity * unitValueCents)` (line 712);
- the grade is aged and re-settled with `grainGradeAfterAging` and
  `settlementGradeAfterStorage` (lines 714-728), and `lastMarketGradeAgeOrdinal` is stamped
  when it changes;
- persisted `storageQuality.storageLossPct` accumulates the Night's physical loss
  (lines 733-747);
- `postMarketRealizedLoss(next, clock, 'storage', storageLossCents, 'inventory')`
  (line 767) debits `losses` and credits `inventory` exactly once for the Night, and only
  when the amount is positive (`src/farmbench/engine/market-system.ts`,
  `postMarketRealizedLoss`, lines 141-169). The heating loss posts separately on the
  `heating` category (line 774).

`computeNav` (`src/farmbench/engine/scoring.ts#computeNav`, line 1063) values inventory
from the persisted lot value, so NAV falls by the same credited amount as the ledger. The
shrink and NAV agree.

## Readout disagreement

`src/farmbench/engine/drying.ts#grainStorageRiskReadout` publishes
`nextDaySpoilagePct` from `wetBinSpoilageBu(quantity, 24, 0.001)` for every lot
(lines 1801-1812). For a staged outdoor lot the Night writer charges
`quantity * 0.001 * 1.5 * 1.4` instead, roughly 11x less at 24 hours; for a lot that just
turned wet the writer charges only the hours actually held (`wetBinNightHours`), while the
readout always assumes 24. `get_storage_status` exposes this number, so the agent plans
against a figure the ledger will not reproduce. This is OAS-04.

## Gaps

- No "posting already made today" key is visible at this call site; the Night pass runs
  once per day, which is the only thing preventing a double post. A replay/resume that
  re-enters the Night phase would double-charge (Low; not re-probed).
- The loss is rounded to whole bushels, so sub-bushel staged lots lose nothing (OAS-06).

## References

- Design intent: `lat.md/finance.md#Night settlement`.
- Source: `src/farmbench/engine/market-system.ts#postMarketRealizedLoss`,
  `src/farmbench/engine/scoring.ts#computeNav`.
