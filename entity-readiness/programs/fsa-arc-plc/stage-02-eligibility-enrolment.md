# Stage 02 — Eligibility and enrolment

Entity: **`arc_plc` program (FSA ARC/PLC)**. Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Declared frame: `standard` ruleset, catalog opening from `buildStartingState` (one 40-acre field, 10,000,000c cash, base acres corn 20/soybean 16/winter_wheat 4, four phases, 365-day horizon); no seed evidence was used and no runtime success is claimed. Evidence classes: source-verified (current code), committed-artifact (dated catalog/data), runtime-probed (none here), historical (prior reports/CHANGELOG only).

**Stage verdict: Partially functional**. Stage-specific findings: P-01, P-06.

## Evidence matrix

| # | Claim checked | Source (file#symbol) | Evidence class | Result |
|---|---------------|----------------------|----------------|--------|
| 1 | `fsaEligibility` gates elections in `apply_grant` from state-derived fields | `engine/programs.ts#fsaEligibility; tools/registry/programs.ts#apply_grant` | source-verified | PASS |
| 2 | Rejections are specific and leave state unchanged | `tools/registry/programs.ts#apply_grant#PROGRAM_CONFLICT#CONSERVATION_NONCOMPLIANCE` | source-verified | PASS |
| 3 | `fsaEligibility` is called from `tools/registry/programs.ts#apply_grant` (source-verified; doc stale). | `engine/programs.ts#fsaEligibility` | source-verified | PASS |
| 4 | Single registry entry, provider-visible, no placeholder/shadow | `tools/registry.ts#TOOL_REGISTRY#providerVisibleTools#TOOL_BY_NAME` | source-verified | PASS |
| 5 | Payment keys are once-per-crop-year | `engine/programs.ts#FSA_PAID_PREFIX#postFsaArcPlc; engine/finance/transfers-night.ts#crpRentalNight` | source-verified | PASS |
| 6 | Gate failures recorded for this stage: `fsaEligibility` is live despite stale documentation; Published Sep 16-Dec 11 FSA signup window is ignored by `apply_grant` | `findings-and-fixes.md#P-01,P-06` | source-verified | FAIL — P-01, P-06 |

## Full trace — TOOL_REGISTRY → schema → availability → handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants

1. TOOL_REGISTRY: `tools/registry.ts#TOOL_REGISTRY` merges `programsToolEntries`, `financeToolEntries`, `leasesToolEntries` and `observeToolEntries` once; `apply_grant`, `close_program_documents`, `file_acreage_report`, `get_programs`, `get_fsa_payment`, `enroll_crp`/`unenroll_crp`.
2. Schema: generated closed schemas from `tools/input-schema-fallbacks.ts#fallbackArgKeysFor`; `runner/tool-validation.ts#validateToolArgs` uses the broader `validationSchemaFor`; no placeholder or shadow registration for these names.
3. Availability: `tools/registry.ts#availableToolsForState` filters phase `M/A/E` or `*`; no hidden opening-state prerequisite gates program tools, so eligibility lives in handlers rather than availability.
4. Handler: `tools/registry/programs.ts#apply_grant` and `#close_program_documents`; `tools/registry/finance.ts#file_acreage_report`/`#get_fsa_payment`; `tools/registry/leases.ts#enroll_crp`; `tools/registry/observe.ts#get_programs`.
5. Engine mutation: `engine/programs.ts#fsaEligibility`, `#arcPaymentCents`, `#plcPaymentCents`, `#acreageSpotCheck`, `#fsaDocumentClosureReady`, `#postFsaArcPlc`; `engine/ledger.ts#postLedgerEntry` posts cash / gov_payments.
6. Scheduler/Night: `engine/finance-system.ts#advanceFinanceSystem` calls `engine/finance/transfers-night.ts#crpRentalNight` (day 200), then `engine/finance/lending-night.ts#settlementSweepsNight` which calls `#postFsaArcPlc` (day 215) and `#auditCertificationsNight`.
7. Observation: `tools/registry/observe.ts#get_programs`/`#get_fsa_payment`, `engine/observe-alerts.ts#programAlerts` (fsa election/acreage/payment, crp rental), `engine/fsa.ts#fsaPaymentReadout` with `signupWindowOpen`/`signupWindowUnenforced`.
8. Ledger/NAV: one `FSA_PAYMENT` cash debit and `gov_payments` credit per crop/year guarded by `FSA_PAID_PREFIX`; CRP posts `CRP rental` cash/gov_payments at day 200; `engine/scoring.ts#computeNav` reads cash/receivables.
9. Invariants: `engine/state/invariants.ts#assertStateInvariants` validates ledger balance, scheduled items and state shape at every tick and snapshot read; no dedicated CRP/FSA program invariant exists.

## Entity-specific notes

Stage 02 focuses on eligibility and enrolment for `arc_plc` — ARC/PLC election, 85% base-acre factor, 86% ARC guarantee, 10% ARC cap, 90,000,000c AGI ceiling, 12,500,000c payment limit, days 30/137/215.

## Stage findings

- **P-01** (Medium) — `fsaEligibility` is live despite stale documentation
- **P-06** (Medium) — Published Sep 16-Dec 11 FSA signup window is ignored by `apply_grant`

See `../findings-and-fixes.md` for severity, exact fix and positive/negative regression scenarios. No runtime success is claimed; runtime-probed evidence is absent by operator instruction.
