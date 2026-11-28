# Verification — eco-carbon-cover

## Frame

Seed **7**, ruleset `standard`, default opening with a cover-crop field and one filed `plant` action, horizon 365 days / 1460 ticks. Source-only: no `bun test`, check chain, dispatcher probe or live provider. Runtime **not re-probed**; economics **not verifiable**.

## Evidence classes

| Class | Instances |
|---|---|
| source-verified | All stage matrices, findings, symbol citations |
| committed-artifact | `lat.md/marketing-channels.md`, `lat.md/entity-readiness-implementation.md` (context only) |
| runtime-probed | None |
| historical | Prior reports / prompt's advisory-gap premise — used only for now-fixed list |

## Source symbols read

`catalog/data/ecosystem-markets/programs.json`, `engine/ecosystem-markets.ts` (`ecosystemPracticeEligible`, `ecosystemEnrollmentRecord`, `ecosystemEnrollmentRecordForSeason`, `ecosystemEvidenceValid`, `ecosystemFieldPracticeEligible`, `verifyEcosystemCreditsFromState`, `verifyEcosystemCreditsForYear`, `ecosystemCreditPaymentCents`, `ecosystemPermanenceClawback`, `ecosystemCreditsNavCents`, `expireEcosystemRecordsForState`), `tools/registry/programs.ts#enroll_ecosystem_market_season / #cancel_ecosystem_enrollment`, `tools/registry/advanced-systems.ts#verify_ecosystem_credits`, `engine/compliance.ts:250`, `engine/scoring.ts:154`, `engine/state/invariants-*.ts`.

## Gap re-verification summary

| Prompt stage | Current source | Disposition |
|---|---|---|
| Catalog identity | row loads, practice bound | verified |
| Enrollment state-bound | one record/field/season, fee posted | verified; EC-01 (code specificity) |
| Evidence authority | state-backed, caller flags ignored | **resolved** |
| Payment once/acre-year | Night auto-settlement live | verified; EC-02 (quote staleness) |
| Clawback/NAV | live | verified |
| Tool surface | enrollment in `programsToolEntries` | EC-03 doc drift |

No source, test, config, `lat.md`, prompt or reference artifact was modified.
