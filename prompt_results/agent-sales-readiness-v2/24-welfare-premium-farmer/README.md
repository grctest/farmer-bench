# 24 - Welfare-premium farmer

Lens: welfare above 65 pays a premium, below 50 penalises, including processor acceptance.

## Verdict

**Fully functional.** (original verdict -> enhanced verdict: Fully functional -> Fully
functional, confirmed.)

- **Technical result:** `welfarePremiumMultiplier` is live and reaches cash in
  `sellLivestockProduct` (`registry-livestock-sales.ts:953-954`, `:1102-1109`), in processor
  transport settlement (`livestock-processing.ts:1136-1141`) and in the processor acceptance
  gate (`:1014-1016`). `WELFARE_MINIMUM_STANDARD` (=50) is enforced at processor delivery
  (`:973-974`), in processor-pickup welfare refusal risk (`livestock-health.ts:420`, `:451`) and
  at the depth outlet (`registry-livestock-depth.ts:582-594`). `sellLivestockProduct` rejects
  caller price args (`registry-livestock-sales.ts:435-447`).
- **Economic result:** the 65-floor premium (max 8%) and the sub-50 discount both change settled
  cash, so the band is real. The acceptance multiplier is echo-only at the main processor outlet
  (F24-1, now Low - welfare is already paid through transport settlement). No dispatcher probe
  was run, so the year-end cash delta is **not re-probed**.

## Enhancement pass

Re-verified against current source: 2 confirmed (F24-2, F24-3), 1 corrected (F24-1,
Medium -> Low), 0 invalidated, 1 new (NEW-01, processed-lot welfare snapshot overridden by a live
herd). F24-1 collides with report 21's F21-2 - the same wrong fix would double-count welfare if
applied twice. Details in [findings-and-fixes.md](findings-and-fixes.md) and
[verification.md](verification.md).

## Files

- [stage-01-orientation.md](stage-01-orientation.md)
- [stage-02-care-actions.md](stage-02-care-actions.md)
- [stage-03-premium-helper.md](stage-03-premium-helper.md)
- [stage-04-penalty-band.md](stage-04-penalty-band.md)
- [stage-05-minimum-standard.md](stage-05-minimum-standard.md)
- [stage-06-processor-acceptance.md](stage-06-processor-acceptance.md)
- [stage-07-public-sale.md](stage-07-public-sale.md)
- [stage-08-settlement.md](stage-08-settlement.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime behaviour is **not re-probed**.
