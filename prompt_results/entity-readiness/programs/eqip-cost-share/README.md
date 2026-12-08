# Entity audit: conservation cost-share program `eqip`

Narrow-entity audit of the EQIP cost-share program and its preapproval / payment path,
source-first, with no runtime probe.

- **Fixed evidence setup**: seed 42, current ruleset, opening scenario "standard
  diversified farm", horizon 365 days.
- **Runtime behaviour**: *not re-probed*. All claims are **source-verified** unless
  labelled otherwise.

## Overall verdict

**Partially functional -> Partially functional** (unchanged).

- **Technical support**: EQIP now runs through the shared extended-program gate with a
  year-scoped preapproval record, a conservation gate, a `eqip:crp` stacking conflict, a
  pool cap, and a scheduled receivable settled once by `grantReceiptsNight`. The
  unresolved gaps are that the "eligible cost" is synthesized as `acres × rate cap`
  rather than the actual practice cost (the caller cost is deliberately ignored), the
  payment lag uses the band minimum (60 days) while the calibrated midpoint is 90, one
  yearly preapproval unlocks any field/practice, and a second EQIP application in the
  same year is refused as a self-conflict even for a different field.
- **Economic result**: pays `min(acres × 3800 × 50%, acres × 3800)` = 1,900 c/acre from a
  45,000,000 c pool, which is generous and bounded, but it is not a share of real
  practice cost and cannot be repeated across fields in one season.

## Enhancement pass

Re-verified against current source (no runtime probe): 6 confirmed, 1 corrected,
0 invalidated, 2 new. The verdict is unchanged, but the new High finding NEW-01 is
material: the EQIP payment is not bound to a field, a practice or any work evidence -
`acres` is caller-declared and uncapped except by the pool - so the "generous and
bounded" economic result is bounded only by the pool, not by the farm. EQ-06's line
range was corrected. See [findings-and-fixes.md](findings-and-fixes.md) and
[verification.md](verification.md).

## Stage documents

| Stage | Document | Verdict |
| --- | --- | --- |
| 1 Program identity | [stage-1-program-identity.md](stage-1-program-identity.md) | Fully functional |
| 2 Preapproval | [stage-2-preapproval.md](stage-2-preapproval.md) | Partially functional |
| 3 Conservation gate | [stage-3-conservation-gate.md](stage-3-conservation-gate.md) | Partially functional |
| 4 Stacking conflict | [stage-4-stacking-conflict.md](stage-4-stacking-conflict.md) | Fully functional |
| 5 Payment and provenance | [stage-5-payment-and-provenance.md](stage-5-payment-and-provenance.md) | Partially functional |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md). Counts: **0 Critical, 2 High,
3 Medium, 4 Low** (9 findings after the enhancement pass).

## Verification

See [verification.md](verification.md).
