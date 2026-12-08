# Honey-grade-buyer-bands farmer audit

Lens: honey grade and buyer standing bands set price and capacity, with a
computed-but-unused premium field.
Entity: apiary colonies → honey lot → livestock product sale.

## Verdict

- **Overall: Fully functional.**
- **Technical support: Fully functional.** `honeyGrade` → `honeyQualityMultiplier` and buyer
  band → `buyerChannelGate` → price/capacity are all live on the sale path.
- **Economic result: Fully functional with minor drift.** Grade and band change cash and
  capacity. The persisted `BuyerStanding.premiumPct` field itself has no reader (the band is
  recomputed from the canonical table), and the suspended gate's 0.5 multiplier is unreachable.

No dispatcher probe was run; all claims are source-derived.

## Enhancement pass

- **Verdict:** original verdict Fully functional -> enhanced verdict Fully functional
  (unchanged; all three Low findings reproduce).
- **Counts:** 3 confirmed / 0 corrected / 0 invalidated / 0 new.
- See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Stage documents

| Stage | File | Result |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional |
| 2 Honey grade | [stage-2-honey-grade.md](stage-2-honey-grade.md) | Functional |
| 3 Standing and gate | [stage-3-standing-gate.md](stage-3-standing-gate.md) | Functional |
| 4 Premium field | [stage-4-premium-field.md](stage-4-premium-field.md) | Partial (field unread) |
| 5 Quality multiplier | [stage-5-quality-multiplier.md](stage-5-quality-multiplier.md) | Functional |
| 6 Capacity | [stage-6-capacity.md](stage-6-capacity.md) | Functional |
| 7 Public sale | [stage-7-public-sale.md](stage-7-public-sale.md) | Functional |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) | Functional (magnitude not probed) |

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
