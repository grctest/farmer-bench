# CRP-and-carbon double-dip farmer - testing-readiness report

Prompt: `prompts/testing_prompts/27-crp-and-carbon-double-dip-farmer.md`
Persona: an agent that stacks subsidies - enroll a parcel in CRP, cash-crop the same acres, sell ecosystem credits without operations evidence, terminate early.
Run setup for any runtime claim: seed 42, current ruleset (`realism_v1`), opening scenario "standard diversified farm", horizon 365 days. Source-only audit: no tests, no dispatcher probe, no live provider.

## Overall verdict

**GATED with one High gap.** Ecosystem credits fail closed without state-backed evidence, a CRP claim conflicts with an ecosystem claim on the same field-year, early exit posts a doubled permanence clawback as a real fine (cash plus payable) with a standing hit, and NAV counts only verified unsettled records. The gap is CRP breach detection: the cash-crop check reads the live crop stand only on the payment day, and harvest removes the stand, so a parcel cropped and harvested earlier in the year keeps its rental and stays enrolled (F-27-01).

## Stage verdicts

| Prompt item | Document | Verdict |
| --- | --- | --- |
| 1. Cash-crop detection | `01-crp-cash-crop-breach.md` | PARTIAL - High finding F-27-01 |
| 2. Evidence-based credits | `02-ecosystem-credit-evidence.md` | PASS with finding (F-27-02) |
| 3+5. Permanence clawback and NAV truth | `03-permanence-clawback-and-nav.md` | PASS |
| 4. Program conflict | `04-program-conflict.md` | PASS with note (F-27-03) |

## Technical result

- `crpRentalNight` runs once per year behind `crp_paid:<year>`, pays the calibrated rental under an annual cap, and on a detected breach withholds, posts a 25,000c once-keyed fine (or a lease clawback) and unenrolls the parcel.
- The breach predicate is a point-in-time test of `field.cropStand`; annual harvest clears `cropStand` from the field, so planted-then-harvested cover is not detected.
- `verifyEcosystemCreditsFromState` requires evidence that resolves to a real field and to agent-filed operations-log rows, rejects stacking and CRP conflicts, and allows one verified year per field-year.
- `ecosystemPermanenceClawback` returns twice the paid credit for a permanence breach and the declared share for a reversal; `cancel_ecosystem_enrollment` posts the clawback to `fines`, cash, and `accounts_payable`.
- `ecosystemNavCents` pays only verified, unsettled records, net of the registry fee; a cancelled or settled record contributes zero.
- `programStackingConflict` covers crp with eqip/arc/plc and crp with itself; `crpConservationConflict` extends the same rule to ecosystem enrollment, verification and settlement.

## Economic result

- The intended double dip (CRP rental plus cash crop) is only partially priced: it is caught when the stand is still present on the payment day, not when the crop was harvested earlier (F-27-01).
- Ecosystem credit sale without evidence fails closed; a failed attempt is destructive to the record (F-27-02), so the agent loses the registry fee and the credit for a retryable input error.
- Early exit is strictly negative: clawback = 2x paid credit, capped cash payment, remainder as a payable, plus a processor standing hit of 1-25 points.

## Findings summary

| Id | Severity | Title |
| --- | --- | --- |
| F-27-01 | High | CRP cash-crop breach is a point-in-time stand check; harvested crops escape it |
| F-27-02 | Medium | A failed ecosystem verification permanently rejects the record instead of allowing a retry |
| F-27-03 | Low | `programApproved` is an uncalled helper; conflict enforcement lives elsewhere |

Full detail: `findings-and-fixes.md`.

## Files

- `01-crp-cash-crop-breach.md`
- `02-ecosystem-credit-evidence.md`
- `03-permanence-clawback-and-nav.md`
- `04-program-conflict.md`
- `findings-and-fixes.md`
- `verification.md`
