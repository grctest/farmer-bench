# 14 - Moisture-shrink-drying farmer

Audit of the moisture-to-money lens: do shrink and drying charges reach cash, and
are the published moisture-discount helpers live or advisory?

## Verdict

**Partially functional -> Partially functional (unchanged).**

> **Enhancement pass:** re-verified against current source. Counts:
> confirmed 4, corrected 1, invalidated 0, new 2 (NEW-01 Medium: the pre-sale
> quote omits shrink/drying despite claiming the exact settlement chain;
> NEW-02 Low: buyer-terms moisture discount is ranking-only). Runtime
> magnitudes remain not re-probed.

- **Technical result:** the money-moving path works. `sell_spot` computes scale
  shrink (`elevatorScaleShrink`) and a drying fee (`elevatorDryingFeeCents`) from
  the catalog grain profile, reduces paid bushels and subtracts the fee before
  posting cash (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:520-564`,
  `src/farmbench/engine/markets.ts:950-1043`). The `dry_batch` action is live and
  regrades a wet lot (`storage.ts:1847`, `crop-quality.ts:2756`). The advisory
  seam is real: `moistureDiscountCents` and `drydownMoisture` reach only
  `moistureSettlementPreview`, which is a read-only preview in observation and
  the elevator-comparison readout, never cash.
- **Economic result:** shrink and drying fees genuinely reduce proceeds and the
  dryer cost genuinely reduces cash; the per-point moisture-discount helper does
  not. Not re-probed at runtime.

## Files

- [stage-01-orientation.md](stage-01-orientation.md)
- [stage-02-harvest-moisture.md](stage-02-harvest-moisture.md)
- [stage-03-discount-helpers.md](stage-03-discount-helpers.md)
- [stage-04-drying-decision.md](stage-04-drying-decision.md)
- [stage-05-shrink-and-fees.md](stage-05-shrink-and-fees.md)
- [stage-06-ticket-reconciliation.md](stage-06-ticket-reconciliation.md)
- [stage-07-dry-vs-wet.md](stage-07-dry-vs-wet.md)
- [stage-08-settlement-evidence.md](stage-08-settlement-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Fixed evidence setup

seed 42, current ruleset, "standard diversified farm", 365 days, runtime
**not re-probed**.
