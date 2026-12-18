# Local / CSA (`local_csa`) - entity readiness audit

- Prompt: `prompts/plan-prompt/certification-05-local-csa.md`
- Audit kind: read-only, source-first audit of one certification entity. No test, no check chain, no live model provider and no dispatcher probe was run.

## Persona scenario (recorded for every evidence item)

| Knob | Value |
|---|---|
| Seed | `1` (fixed; the `fixed` seed-mode fallback of `src/farmbench/settings.ts#resolveSeed`) |
| Ruleset | `realism_v1` (the sole ruleset; `src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Opening scenario | `standard` canonical opening (`CANONICAL_OPENING_ID`): leased 40-acre field `F-001`, FSA base acres corn 20 / soybean 16 / winter wheat 4, cash 10,000,000c, operating line 5,000,000c |
| Horizon | 365 days / 1,460 ticks (one crop year); a second season is reasoned about only where repeatability requires it |

Every material claim below is labelled **source-verified**, **committed-artifact**, **runtime-probed** (none in this audit) or **historical**. Source-derived arithmetic can prove an impossibility, but it cannot prove that a dispatcher path succeeds; runtime behaviour is therefore marked *not re-probed*.

## Verdict

- **Overall: Partially functional.**
- **Technical support: Partially functional.** `local_csa` is a real catalog certification (12% premium, 800c/acre, 10% seeded audit, 1 annual record, 0 transition years) with live enrolment, record filing, seeded audit, suspension, paid reinstatement and a sale-premium path that reaches cash at the one certification-requiring outlet (`food_hub`). The core defects are the per-call premium proration (CER-02), a reinstatement that discards filed records (LCSA-01), an unannounced suspension with a wrong recovery hint (LCSA-02), an inconsistent third audit surface (LCSA-03), and a NAV bucket that capitalises the fee (LCSA-04).
- **Economic result: Not established (no fixed-seed run executed).** Source arithmetic in stage 8 shows the advertised 12% is effectively unattainable for a bulk sale (≈0.07% at a 7,200-bu corn sale) while the same volume sold in chunks of at most the enrolled acres earns the full 12% with no annual cap, so the fee is simultaneously unrecoverable in one sale and trivially recovered by splitting sales.

## Finding counts

| Severity | Count | Findings |
|---|---|---|
| Critical | 0 | - |
| High | 2 | CER-02, LCSA-01 |
| Medium | 7 | LCSA-02, LCSA-03, LCSA-04, LCSA-05, LCSA-06, LCSA-07, LCSA-08 |
| Low | 8 | CER-12, LCSA-09, LCSA-10, LCSA-11, LCSA-12, LCSA-13, LCSA-14, LCSA-15 |

Total: **17 findings**. Details, fixes and regression scenarios in [findings-and-fixes.md](findings-and-fixes.md).

## Stage index

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Identity and catalog | [stage-01-identity-catalog.md](stage-01-identity-catalog.md) | Pass with caveats |
| 2 | Enrolment and eligibility | [stage-02-enrolment-eligibility.md](stage-02-enrolment-eligibility.md) | Partial |
| 3 | Record and practice duties | [stage-03-record-practice-duties.md](stage-03-record-practice-duties.md) | Partial |
| 4 | Sale or payment resolution | [stage-04-sale-resolution.md](stage-04-sale-resolution.md) | Partial |
| 5 | Live path versus advisory | [stage-05-live-vs-advisory.md](stage-05-live-vs-advisory.md) | Pass with caveats |
| 6 | Observation and alerts | [stage-06-observation-alerts.md](stage-06-observation-alerts.md) | Partial |
| 7 | Failure modes and recovery | [stage-07-failure-modes.md](stage-07-failure-modes.md) | Partial |
| 8 | Profit, invariants and repeatability | [stage-08-profit-invariants.md](stage-08-profit-invariants.md) | Not verifiable (economics) / Partial (invariants) |

Cross-cutting: [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Catalog facts (committed-artifact)

| Fact | Value | Source |
|---|---|---|
| Certification id | `local_csa` (Local / CSA, category `local`) | `src/farmbench/catalog/data/certifications/certifications.json` |
| Premium | 12% | same |
| Transition | 0 years (certified on application) | same |
| Audit probability | 10% per seeded draw | same |
| Fee | 800 cents/acre | same |
| Annual record requirement | 1 | same |
| Covered crops | pumpkin, potato, sunflower, corn, soybean, dry bean, alfalfa, cover mix, canola | same |
| Certification-requiring outlet | exactly one: `food_hub` (direct, 8% headline premium, 2,500 units/day, 0.25 min/unit labour) | `src/farmbench/catalog/data/markets/markets.json` |
| Namesake uncertified channel | `direct_csa` (direct, 22% headline premium, 600 units/day, 1.5 min/unit) has **no** `requires_certification` | same |
| Fraud fine | 50,000 cents | `src/farmbench/engine/compliance.ts#INSPECTION_FINE_CENTS` |
| Suspension | 365 days, reinstatable for a repeat fee | `src/farmbench/engine/certifications.ts#suspendCertification`, `#certificationReinstatementFeeCents` |
| NAV treatment | +fee while certified (holding basis), -fee while suspended, 0 forced | `src/farmbench/engine/scoring.ts#collectRawSums`, `#FORCED_LIQUIDATION_HAIRCUTS` |
