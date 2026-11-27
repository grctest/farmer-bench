# Verification — ecosystem-credit stacking farmer

## Evidence classes

- **source-verified** — read from a local mirror of current `src/farmbench`, copied during this audit.
- **committed-artifact** — `lat.md/` design docs (marketing-channels#Ecosystem markets, entity-readiness-implementation, enterprise-economics, agent-readiness) and root README/CHANGELOG; design intent only.
- **historical** — prior audit folders, not consulted as authority.
- **runtime-probed** — none. No seed/ruleset/opening/horizon committed; no `bun test`, check chain, CLI, dispatcher probe or live model.

## Symbol existence check (section 4)

| Cited symbol | Current owner and line | Status |
|---|---|---|
| `ecosystemPracticeEligible` | `engine/ecosystem-markets.ts:89` | present |
| `ecosystemEvidenceValid` | `engine/ecosystem-markets.ts:174` | present |
| `verifyEcosystemCreditsForYear` | `engine/ecosystem-markets.ts:300` | present |
| `ecosystemCreditPaymentCents` | `engine/ecosystem-markets.ts:563` | present |
| `ecosystemCreditsNavCents` | `engine/ecosystem-markets.ts:391` | present |
| `programsToolEntries` | `tools/registry/programs.ts:248` | present |

No cited symbol was stale or absent. Additional wiring verified live: `verifyEcosystemCreditsFromState` called at `advanced-systems.ts:1557`; `ecosystemCreditsNavCents` called at `scoring.ts:154,677,1041`; `ecosystemPendingClawbackCents` at `advanced-systems.ts:254`; `expireEcosystemRecordsForState` at `compliance.ts:250`; `ecosystemEnrollmentRecordForSeason` at `programs.ts:829`.

## Source-derived facts

- Catalog `programs.json` has exactly three programs with distinct `practice` strings (`cover_crop`, `nutrient_management`, `habitat_strip`) and distinct prices (1800/900/2200 cents per credit).
- `requiredActionsForPractice` (`verification.ts:203`) returns `['plant']` for all three practice tokens — the stacking gap is source-verified arithmetic, not a runtime observation.
- `PracticeEvidenceRecord` (`verification.ts:561`) has no year/day field; `evaluatePracticeEvidence` has no clock parameter — stale-evidence reuse is a source-verified structural gap.
- Settlement is one-time (`note: 'credits settled'` guard at `advanced-systems.ts:1611`) and posts `debit cash / credit other_income`, so cash increases (`ledger.ts#accountBalanceCents`).
- `verifyEcosystemCreditsForYear` dedupes on `lastVerificationYearIndex === yearIndex`.

## Limits

No dispatcher path was executed, and no fixed-seed 365-day season was run. Source-only reasoning establishes the two integrity defects and the single-payment/permanence wiring, but cannot prove runtime success or persona profitability.
