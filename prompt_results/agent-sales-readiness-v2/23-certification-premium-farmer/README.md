# 23 - Certification-premium farmer

Lens: an active certification multiplies sale price, and a failed audit must remove it.

## Verdict

**Fully functional.**

- **Technical result:** every named seam is live. `createCertificationApplication` is exposed by
  the `apply_certification` tool and mutates persisted state
  (`registry/certification.ts:151-225`); `certificationPremiumPct` is consumed by
  `resolveCertificationSale` (`certifications.ts:1026`, `:1041`); `resolveCertificationSale` is
  called by five public sale outlets; a failed audit suspends the claim and zeroes the premium
  (`certifications.ts:1060-1087`); `ORGANIC_TRANSITIONAL_DEFINITION` is honoured through the same
  effective-status read.
- **Economic result:** the premium multiplies revenue before the ledger posting
  (`registry-livestock-sales.ts:1102-1109`, `markets-specialty.ts:1773`,
  `logistics.ts:1827`, `markets-tool-sell-spot.ts:671`), so it reaches cash, not just labels.
  No `--seed 1` dispatcher probe was run, so the year-end premium delta is **not re-probed**.

## Files

- [stage-01-orientation.md](stage-01-orientation.md)
- [stage-02-application.md](stage-02-application.md)
- [stage-03-transition-definition.md](stage-03-transition-definition.md)
- [stage-04-premium-helper.md](stage-04-premium-helper.md)
- [stage-05-sale-resolution.md](stage-05-sale-resolution.md)
- [stage-06-audit-failure.md](stage-06-audit-failure.md)
- [stage-07-channel-access.md](stage-07-channel-access.md)
- [stage-08-settlement.md](stage-08-settlement.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime behaviour is **not re-probed**.
