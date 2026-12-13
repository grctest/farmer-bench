# Ecosystem-credit stacking farmer - agentic readiness audit (v6)

Prompt: `prompts/scenario-prompts/101-ecosystem-credit-stacking-farmer.md`

Fixed setup: seed `42`, ruleset `realism_v1`, opening scenario "standard diversified
farm", horizon 365 days. **Runtime not re-probed** (no dispatcher probe authorized).
Claims are **source-verified** unless marked otherwise.

## Overall verdict

**Partially functional.**

- **Technical support: partially functional.** All three credit programs load from
  `src/farmbench/catalog/data/ecosystem-markets/programs.json`; eligibility is
  practice-and-crop bound (`ecosystemPracticeEligible`); the live verify tool binds
  caller evidence to filed operations-log rows (`verifyEcosystemCreditsFromState`,
  `src/farmbench/tools/registry/advanced-systems.ts:2095`); verification is once per
  program-year with a programme-priced payment and no caller price; permanence
  clawback posts a real fine (`cancel_ecosystem_enrollment`,
  `ecosystemPermanenceClawback`); NAV counts verified unsettled records
  (`ecosystemCreditsNavCents`). Gaps: the annual enrollment tool lacks the duplicate
  and stacking guards the season tool enforces (EC-01), and practice evidence is not
  year-bound (EC-02).
- **Economic viability: not established.** No fixed-seed 365-day credit-stacking run
  exists or was executed; registry fees, measurement uncertainty and clawback are not
  reconciled against payments in any margin view.

## Index

| Document | Contents |
|---|---|
| `01-practice-mapping.md` | Stage 1 - three programs, distinct practices |
| `02-evidence-authority.md` | Stage 2 - state-bound evidence, stale records |
| `03-single-payment.md` | Stage 3 - once-per-year payment, cross-program duplicates |
| `04-permanence.md` | Stage 4 - clawback and NAV |
| `05-reachability.md` | Stage 5 - tools, enabling paths, second season |
| `findings-and-fixes.md` | Ranked findings with exact fixes and regressions |
| `verification.md` | Fixed setup, verified / not verified, queries, environment |

## Finding counts

Critical 0 - High 0 - Medium 2 - Low 2

## Prior finding IDs re-checked

- F101-01: **resolved in current source** - `ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS`
  (`src/farmbench/catalog/ecosystem-markets.ts`) now maps `cover_crop: ['plant']`,
  `nutrient_management: ['fertilize']`, `habitat_strip: ['plant', 'terminate']`, so
  one filed action cannot substantiate all three claims (and one field-year cannot
  hold two active records at verification).
- Program-authority wave: resolved items (certification confirmation, FSA day-137
  check, CRP Night rental, persisted default consequences) are not re-reported.
