# Surface 2 - value conservation

Design: `lat.md/scoring.md#Settlement trust boundaries` and
`lat.md/invariants.md#Invariant hub` - a partial delivery cannot mint or destroy value.

## Authority

`src/farmbench/engine/livestock-value.ts#removeHeadAndValue` (line 140):

- 203-208: `proportional = round(startValue * headRemoved / head)`; the removed value
  is the whole book value at a full removal, otherwise the clamped proportional share.
- 231-241: `remainingValue = 0` at zero head else `startValue - valueRemoved`; the
  function throws unless both sides are safe integers, non-negative and sum exactly to
  the starting value.
- `#apportionHead` (line 60) distributes the remaining head over cohorts/batches with a
  largest-remainder rule and index tie-break, so the split is deterministic and sums
  exactly.

## Runtime probe (seed 1)

- H-001: 60 head, 48,000c -> remove 1: removed 800c, remaining 59 head / 47,200c;
  `800 + 47,200 === 48,000` (true).
- Full removal: remaining value is forced to 0 and the removed value is the whole book.
- Zero head: the herd object is returned unchanged.

## Verdict

Conservation holds exactly on every accepted removal in the probe, and a violation is
a thrown error rather than a silent imbalance.
