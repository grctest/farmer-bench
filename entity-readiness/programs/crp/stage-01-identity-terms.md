# Stage 01 — Identity and terms

Entity: **`crp` program (Conservation Reserve Program)**. Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Declared frame: `standard` ruleset, catalog opening from `buildStartingState` (one 40-acre field, 10,000,000c cash, base acres corn 20/soybean 16/winter_wheat 4, four phases, 365-day horizon); no seed evidence was used and no runtime success is claimed. Evidence classes: source-verified (current code), committed-artifact (dated catalog/data), runtime-probed (none here), historical (prior reports/CHANGELOG only).

**Stage verdict: Partially functional**. Stage-specific findings: P-04.

## Evidence matrix

| # | Claim checked | Source (file#symbol) | Evidence class | Result |
|---|---------------|----------------------|----------------|--------|
| 1 | Published constants and rules load from engine and calibrated catalog | `engine/programs.ts#FSA_AGI_CEILING_CENTS#FSA_PAYMENT_LIMIT_CENTS#FSA_BASE_ACRE_FACTOR_PCT; engine/calibrated-finance.ts#FSA_CALIBRATED_RULES` | source-verified | PASS |
| 2 | `get_programs` publishes the persisted program seam | `tools/registry/observe.ts#get_programs` | source-verified | PASS |
| 3 | `catalog/data/parcels.json#crp_ready_strip_35` carries feature `program_eligible` but no engine reads it (source-verified). | `catalog/data/parcels.json#crp_ready_strip_35` | committed-artifact + source-verified | PASS |
| 4 | Single registry entry, provider-visible, no placeholder/shadow | `tools/registry.ts#TOOL_REGISTRY#providerVisibleTools#TOOL_BY_NAME` | source-verified | PASS |
| 5 | Payment keys are once-per-crop-year | `engine/programs.ts#FSA_PAID_PREFIX#postFsaArcPlc; engine/finance/transfers-night.ts#crpRentalNight` | source-verified | PASS |
| 6 | Gate failures recorded for this stage: CRP live path ignores published calibrated terms and the parcel eligibility flag | `findings-and-fixes.md#P-04` | source-verified | FAIL — P-04 |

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

Stage 01 focuses on identity and terms for `crp` — conservation enrolment on `crp:*` parcel keys; live payment is day-200 rental from `crpRentalNight`, not FSA day-215 settlement.

## Stage findings

- **P-04** (High) — CRP live path ignores published calibrated terms and the parcel eligibility flag

See `../findings-and-fixes.md` for severity, exact fix and positive/negative regression scenarios. No runtime success is claimed; runtime-probed evidence is absent by operator instruction.
