# Stage 12 — Profit, invariants and repeatability (auto scraper, rerun3)

Verified current: capital, service, power and residual labour post through ledger/NAV; a second season preserves condition, service due and rule binding; guard paths fail safely. Verdict: partially functional because A-F1/A-F3 remain; economic viability not verifiable.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Ledger/NAV | `ledger.ts#postLedgerEntry`, `scoring.ts#automationCapitalCents` | source-verified | pass |
| Invariants | `state/invariants.ts#assertStateInvariants` | source-verified | pass |
| Observation | `observe.ts#buildObservation` | source-verified | pass |
| Repeat season | asset condition/rule persisted | source-verified | pass |
| Guard paths | all purchase/rule/power/condition failures fail safely | source-verified | pass |
| Fixed-seed profitability | no dispatcher run | not re-probed | economic not verifiable |

## Full trace

- **Settlement:** capital/service/labour posted once; saved labour changes schedulable capacity, not cash.
- **Durability:** asset records survive tick/phase/year; invariants hold.
- **Technical vs economic:** real 0.6 manure effect source-verified; no runtime profitability claim.

## Findings / now-fixed

- Carries A-F1/A-F3. **A-F2 resolved** (stage 6). No money mint from a failed automation at source.

## Renewal (current source, 2026-11-30)

**Stage 12 — Profit, invariants and repeatability (auto scraper, rerun3)** is **fully functional** against current source. Live symbols for this path include `buyAutomationAsset`, `assetForRule`, `boundAssetIdsForRules`, `useAutomationAsset`, `serviceAutomationAsset`, `sellAutomationAsset`, `runNightAutomations`, `automation-effects.ts#autoScraping`, `get_automation_status`, `buildObservation`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
