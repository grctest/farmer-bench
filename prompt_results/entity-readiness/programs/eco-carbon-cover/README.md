# Ecosystem program `eco-carbon-cover` — current-source audit

## Verdicts

| Dimension | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — catalog row, state-bound enrollment, evidence-backed verification, once-per-year credit payment, clawback and NAV are all live; three fidelity/doc gaps remain. |
| Economic viability | **Not verifiable** — no fixed-seed dispatcher probe authorized. |

## Frame / evidence labels

Seed **7**, ruleset `standard`, opening scenario: default farm with a cover-crop field and filed `plant` action, horizon 365 days / 1460 ticks (one-season contract via `enroll_ecosystem_market_season`). **source-verified** = direct `src/farmbench/**` read; **committed-artifact** = `lat.md/marketing-channels.md`, `lat.md/entity-readiness-implementation.md`, README, CHANGELOG; **runtime-probed** = none; **historical** = prior reports. No dispatcher, `bun test`, check chain or live provider. Runtime **not re-probed**.

## Live authority (source-verified)

Catalog `eco-carbon-cover` (`catalog/data/ecosystem-markets/programs.json`): carbon, practice `cover_crop`, crops corn/soybean/winter_wheat, 5-year contract (short-term 1-year option), permanence 10 years, fee 350¢/acre, price 1800¢/tCO2e. `engine/ecosystem-markets.ts`: `ecosystemPracticeEligible:89`, `ecosystemEnrollmentRecordForSeason:287`, `verifyEcosystemCreditsFromState:336`, `ecosystemCreditPaymentCents:563`, `ecosystemPermanenceClawback:586`, `ecosystemCreditsNavCents:391`, `expireEcosystemRecordsForState:477`. Tools: `tools/registry/programs.ts#enroll_ecosystem_market_season:774-903`, `#cancel_ecosystem_enrollment:905-1015`; `tools/registry/advanced-systems.ts#verify_ecosystem_credits` (handler at `:1530-1590`). Night expiry/settlement via `engine/compliance.ts:250`; NAV via `engine/scoring.ts:154`.

## Top findings

| ID | Sev | Summary |
|---|---|---|
| EC-01 | Medium | Practice/crop eligibility not checked with a specific code in the live enrollment handler |
| EC-02 | Low | Payment settles from a verification-time quote; later catalog price changes are not re-read |
| EC-03 | Low | Prompt cites `advancedSystemsToolEntries` for enrollment; enrollment lives in `programsToolEntries` |

## Now-fixed

All five section-4 helpers exist and are live; the catalog row loads; evidence verification is state-backed; payment posts once at Night; clawback and NAV are wired. No "advisory-only" gap remains in this entity.

## Stage index

| # | File | Bottom line |
|---|---|---|
| 1 | [stage-01-catalog-identity.md](stage-01-catalog-identity.md) | PASS |
| 2 | [stage-02-enrollment.md](stage-02-enrollment.md) | PARTIAL (EC-01) |
| 3 | [stage-03-evidence-authority.md](stage-03-evidence-authority.md) | PASS |
| 4 | [stage-04-payment.md](stage-04-payment.md) | PASS with EC-02 |
| 5 | [stage-05-clawback-nav.md](stage-05-clawback-nav.md) | PASS |

Supporting: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).
