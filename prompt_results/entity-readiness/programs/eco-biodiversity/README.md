# Entity audit: ecosystem program `eco-biodiversity`

Narrow-entity audit of the catalog ecosystem program `eco-biodiversity` (pollinator
habitat program, practice `habitat_strip`, unit `habitat-acre-year`) through the public
tool surface, source-first, with no runtime probe.

- **Fixed evidence setup**: seed 42, current ruleset, opening scenario "standard
  diversified farm", horizon 365 days.
- **Runtime behaviour**: *not re-probed*. Every claim is **source-verified** unless
  labelled otherwise. No `bun test`, no check chain, no model provider, no dispatcher
  probe was run.

## Overall verdict

**Partially functional -> Partially functional** (unchanged).

- **Technical support**: the catalog row loads and is validated, eligibility is
  practice+crop bound, enrollment persists a state record and charges the 400 c/acre
  registry fee, verification is state-backed for operations-log evidence, and a single
  payment posts through both a manual settle tool and a Night auto-settle sweep. The
  weak gates are: remote-sensing evidence is advisory-only, stacking only compares a
  record's *start* year, the one-season option collapses the advertised five-year
  permanence to one year, and the non-season enroll tool has no duplicate/stacking
  guard.
- **Economic result**: a verified record pays `credits × 2200 c` per habitat-acre-year,
  minus the 400 c/acre registry fee in NAV. The income is real and bounded, but a
  record can only settle once ever (free-text note guard) and the five-year permanence
  term is not actually enforceable through the season path, so the advertised
  permanence/stacking economics are not delivered.

## Enhancement pass

Re-verified against current source (no runtime probe): 5 confirmed, 4 corrected,
0 invalidated, 4 new. The verdict is unchanged: no new Critical, but EB-05 was
re-graded Medium -> High (matching the sibling eco reports), EB-07 Low -> Medium, and
four new findings were added (caller-label crop eligibility, NAV without the pending
clawback, a cancel tool that reports success without cancelling, and unchecked
duplicate record ids). See [findings-and-fixes.md](findings-and-fixes.md) and
[verification.md](verification.md).

## Stage documents

| Stage | Document | Verdict |
| --- | --- | --- |
| 1 Catalog identity | [stage-1-catalog-identity.md](stage-1-catalog-identity.md) | Fully functional |
| 2 Eligibility | [stage-2-eligibility.md](stage-2-eligibility.md) | Partially functional |
| 3 Enrollment | [stage-3-enrollment.md](stage-3-enrollment.md) | Partially functional |
| 4 Evidence authority | [stage-4-evidence-authority.md](stage-4-evidence-authority.md) | Partially functional |
| 5 Payment, permanence, stacking | [stage-5-payment-permanence-stacking.md](stage-5-payment-permanence-stacking.md) | Partially functional |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md). Counts: **0 Critical, 3 High,
8 Medium, 2 Low** (13 findings after the enhancement pass).

## Verification

See [verification.md](verification.md).
