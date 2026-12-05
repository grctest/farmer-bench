# Ecosystem-credit stacking farmer — audit (prompt 101)

Scope: whole-farm revenue from verified carbon, water-quality and biodiversity
credits, no certification premium; evidence and clawback carry the season.
Persona record: seed `42` (chosen, not run), single `realism_v1` ruleset,
standard opening state, 365-day horizon (year 0). Runtime NOT re-probed
(no shell/tests/providers); claims labelled **source-verified**,
**committed-artifact**, or **historical**.

## Verdict

- **Technical: FUNCTIONAL with Medium friction.** Enroll → state-bound verify →
  NAV bucket → manual or Night settlement (once) → clawback is wired end-to-end.
  Remaining issues: stale operations-log evidence is accepted (F101-02, Medium),
  the two enrollment tools diverge (F101-03, Medium), and same-field stacking is
  blocked by design without disclosure (F101-04, Low).
- **Economic (source arithmetic, practice costs excluded):** net-of-registry-fee
  per acre-year — carbon 0.35×1,800−350 = **280c**, water-quality
  12×900−250 = **10,550c**, biodiversity 1×2,200−400 = **1,800c**. Water-quality
  dominates; because only one programme may claim a field-year, the whole-farm
  optimum is field allocation, not same-field stacking. Practice costs (plant /
  fertilize work orders, soil tests, imagery) run through normal paid paths and
  are not quantified here — viability is **not proven** by this audit.

## Documents

- `01-practice-mapping.md` — distinct practice per programme (F101-01 resolved)
- `02-evidence-authority.md` — evidence binding and staleness (F101-02)
- `03-single-payment.md` — pay-once, NAV, settlement paths
- `04-permanence.md` — clawback and NAV bookkeeping
- `05-reachability.md` — enrollment surfaces, deadlines, second season (F101-03)
- `findings-and-fixes.md`, `verification.md`

## Headline re-verification

Prompt still-open F101-01 (`requiredActionsForPractice` maps all three practices
to `['plant']`) is **resolved in current source**: the catalog now carries
distinct sets (`catalog/ecosystem-markets.ts:20-26`) with a committed test.
It is not re-reported as open; F101-02 is its residual evidence gap.
