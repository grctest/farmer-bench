# `eco-carbon-cover` program — entity audit

## Verdicts

| Dimension | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — eligibility, one-season enrollment, state-backed verification, engine-derived credit payment, once-only settlement, Night expiry settlement and permanence clawback are wired. Gaps: no duplicate per-field/season enrollment guard, caller-chosen record ids, and no published verification deadline in the readout. |
| Economic viability | **Not verifiable** — no authorized fixed-seed 365-day dispatcher probe; economics are source-derived only. |

## Frame / evidence labels

- Seed **7**, ruleset `standard`, opening scenario: default farm with a corn field and filed `plant` operations, horizon 365 days / 1460 ticks. **No dispatcher probe, `bun test`, full check chain or live provider was run.**
- **source-verified** current `src/farmbench`; **committed-artifact** design docs; **runtime-probed** none; **historical** prior audits not used for status.

## Entity facts (source-verified)

- Catalog row `eco-carbon-cover`: kind `carbon`, practice `cover_crop`, eligible crops corn/soybean/winter_wheat, 5-year catalog term, `permanence_years:10`, fee 350¢/acre, price 1,800¢/tCO2e — `catalog/data/ecosystem-markets/programs.json`.
- `ecosystemPracticeEligible` (engine/ecosystem-markets.ts:89) checks practice + eligible crop; `ecosystemFieldPracticeEligible` (line 211) additionally requires a real field, acres within field and agent-filed operations in `extendedSystems.operationsLog`.
- `enroll_ecosystem_market_season` (tools/registry/programs.ts:776) derives a one-year contract, posts the registry fee and persists a record; `verify_ecosystem_credits` (tools/registry/advanced-systems.ts:1511) calls `verifyEcosystemCreditsFromState`; `settle_ecosystem_credits` (line 1593) pays once from `ecosystemCreditPaymentCents`; `cancel_ecosystem_enrollment` (registry/programs.ts:905) posts the permanence clawback as a fine.
- Night auto-settlement: `expireEcosystemRecordsForState` (engine/ecosystem-markets.ts:477) is called by `engine/compliance.ts#sweepNight:250`.

## Top findings

| ID | Sev | Summary |
|---|---|---|
| EC-01 | High | No duplicate per-field/season enrollment guard; caller-supplied `recordId` accepted |
| EC-02 | Medium | Permanence clawback is a fine only, and 10-year permanence vs 1-year contract makes cancellation punitive |
| EC-03 | Medium | No verification deadline disclosed by the enrollment/verification readouts |
| EC-04 | Low | Prompt cites `advancedSystemsToolEntries` for enrollment; enrollment actually lives in `programsToolEntries` |

## Stage documents

| Stage | File | Bottom line |
|---|---|---|
| 1 | [stage-01-catalog-identity.md](stage-01-catalog-identity.md) | PASS |
| 2 | [stage-02-enrollment.md](stage-02-enrollment.md) | PARTIAL (EC-01) |
| 3 | [stage-03-evidence-authority.md](stage-03-evidence-authority.md) | PASS |
| 4 | [stage-04-payment.md](stage-04-payment.md) | PASS |
| 5 | [stage-05-clawback-nav.md](stage-05-clawback-nav.md) | PARTIAL (EC-02/EC-03) |

Supporting: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).
