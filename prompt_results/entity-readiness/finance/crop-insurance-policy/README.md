# Crop insurance policy — individual-entity readiness audit (index)

## Audit frame (declared, not executed)

- **Entity:** `crop insurance policy` — per-crop policy with notice/claim deadlines; prompt-cited anchors `createInsurancePolicy` deadlines 15/137/200 and `preventedPlantingCents` factor 0.55.
- **Persona:** an agent playing one 365-day season who reads terms, enrolls, honours notice/premium/claim deadlines, settles once and tracks standing.
- **Seed:** `1` (declared only); **ruleset:** `standard`; **opening scenario:** shipped standard opening finance/insurance state; **horizon:** 365 days / 1,460 ticks.
- **Authorization:** no dispatcher probe, `bun test`, full check chain or live provider was run. Claims are **source-verified** or **committed-artifact**; none are runtime-probed.

## Overall verdict

**Partially functional.**

- **Technical support: partially functional (source-verified).** Enrollment derives APH/price/premium/subsidy/deadlines from the calibrated RMA catalog, premium bills on the due day, indemnity is computed live at day-365 settlement, prevented-planting and appeal paths are wired, and claim payouts are invariant-guarded. Gaps: the prompt's deadlines are stale fallback literals; a fraud fine is silently skipped when cash is insufficient; the adjuster is deliberately standing-neutral.
- **Economics: not verifiable** source-only.

## Top findings

| ID | Severity | Summary |
|---|---|---|
| CI-01 | Medium | Prompt deadlines 15/137/200 are only `createInsurancePolicy` fallbacks; live tool uses calibrated 74/196/227. |
| CI-02 | Medium | Day-365 fraud fine is skipped entirely when cash is below the fine, rather than accrued as a payable. |
| CI-03 | Medium | No entity-specific economics/repeatability evidence. |
| CI-04 | Low | Adjuster service is `standingNeutral`, so reputation consequences do not change insurance terms. |

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity and terms | `stage-01-identity-and-terms.md` | Partially functional (drift) |
| 2 Opening and eligibility | `stage-02-opening-and-eligibility.md` | Functional |
| 3 Pricing and settlement math | `stage-03-pricing-and-settlement-math.md` | Functional |
| 4 Nightly life and deadlines | `stage-04-nightly-life-and-deadlines.md` | Partially functional |
| 5 Cross-instrument gates | `stage-05-cross-instrument-gates.md` | Functional |
| 6 Reputation and standing | `stage-06-reputation-and-standing.md` | Functional (standing-neutral) |
| 7 Observation and alerts | `stage-07-observation-and-alerts.md` | Functional |
| 8 Failure modes and recovery | `stage-08-failure-modes-and-recovery.md` | Partially functional |
| 9 Profit, invariants, repeatability | `stage-09-profit-invariants-and-repeatability.md` | Not verifiable (economics) |

`verification.md` records exact symbol status and evidence class.
