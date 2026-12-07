# 24 - Welfare-premium farmer

Lens: welfare above 65 pays a premium, below 50 penalises, including processor acceptance.

## Verdict

**Fully functional.**

- **Technical result:** `welfarePremiumMultiplier` is live and reaches cash in
  `sellLivestockProduct` (`registry-livestock-sales.ts:953-954`, `:1102-1109`), in processor
  transport settlement (`livestock-processing.ts:1136-1141`) and in the processor acceptance
  gate (`:1014-1016`). `WELFARE_MINIMUM_STANDARD` (=50) is enforced at processor delivery
  (`:973-974`) and in cull-health reasons (`livestock-health.ts:420`, `:451`).
  `sellLivestockProduct` rejects caller price args (`registry-livestock-sales.ts:435-447`).
- **Economic result:** the 65-floor premium (max 8%) and the sub-50 discount both change settled
  cash, so the band is real. One price dock is dropped at the main processor outlet (F24-1).
  No `--seed 1` dispatcher probe was run, so the year-end cash delta is **not re-probed**.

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
