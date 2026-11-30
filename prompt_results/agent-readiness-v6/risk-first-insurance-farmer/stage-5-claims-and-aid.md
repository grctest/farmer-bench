# Stage 5 — Claims and aid

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Fully functional by source** (F16-01 re-verified fixed).

## Scope

`report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial`, `claim_non_crop_loss`, `claim_disaster_aid`, `apply_grant`; event/policy/asset evidence, notice windows, documents, dedupe, denial codes, Night caller for prevented planting.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | Insurance/disaster/program tools registered once with exact actions. | `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries`; `disaster-aid.ts#disasterAidToolEntries`; `programs.ts#programsToolEntries` | source-verified | Pass |
| Reachable | Claim windows and policy/event evidence required; documents state-derived. | `insurance.ts:371`; `insurance-engine.ts#cropClaimReadiness` / `#reportCropLossNotice` | source-verified | Pass |
| Executed | Handlers file claims/appeals with typed result codes and dedupe keys. | `insurance-engine.ts#insuranceAppealDecision`; `disaster-aid.ts#evaluateDisasterAid`; `programs.ts#evaluateExtendedProgram` | source-verified | Pass |
| Effective | Indemnity from state-derived APH/price and adjuster evidence; caller labels ignored. | `insurance-engine.ts#indemnityCents`; `non-crop-insurance.ts#claimPayoutCents` / `#resolveNonCropLoss` | source-verified | Pass |
| Observable / recoverable | Denial codes and enabling tools in result data; `settleDuePreventedPlanting` Night caller present. | `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight` | source-verified | Pass |
| Settled / durable | Receivable/payment postings once; dedupe keys prevent double claims. | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `programs.ts#acreageReportKey` | source-verified | Pass |
| Repeatable / economical | Second claim cycle structurally available; indemnity economics not probed. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** six named tools.
- **Registration / availability predicate:** policy/event/asset evidence and windows.
- **Handler:** claims/appeals/aid filed with state-derived evidence.
- **Engine mutation:** claim/appeal/grant records and receivables persisted.
- **Scheduler / Night caller:** `insuranceSettlementNight` settles prevented planting.
- **Persisted state / invariants:** claim records deduped.
- **Observation / alert:** denial codes and enabling tools.
- **Ledger / NAV / settlement:** indemnities/aid posted once; receivables in NAV.

## Positive path

File a timely documented crop loss; assert readiness, indemnity posting and no caller-label override.

## Negative / guard path

File late or with caller-supplied `documentsComplete=true` but no filings; assert rejection with `ignoredArgs` (F16-01 fixed).

## Findings raised in this stage

None (F16-01 re-verified fixed). See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence caveat

Source-only at `b170effb`; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/emergency-response.ts#MAX_UNMITIGATED_LOSSES`, `src/farmbench/engine/emergency-response.ts#REPLANT_SEED_UNITS`, `src/farmbench/engine/emergency-response.ts#REPLANT_YIELD_FACTOR`, `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy`. Historical stage analysis above is retained; no runtime probe was run.
