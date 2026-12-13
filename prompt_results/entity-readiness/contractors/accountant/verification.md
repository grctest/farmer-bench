# Verification - accountant (`accountant`)

## Method

Source-only audit of the current tree (`/workspace/farmer-bench`). No app, dispatcher, test suite, check chain or model provider was run. Fixed setup for any future probe: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Semantic `lat search` was unavailable; navigation used direct reads.

## Verified in this session (source-verified)

- `src/farmbench/engine/consultation.ts`: `SPECIALISTS.accountant` (20,000c/5d/0.88/0.02/no conflict), `SPECIALIST_TOPICS`, caps, brief gate, `requestConsultation`, fee ledger, `advanceConsultationNight`, accountant deliverable/tax markers, suggestion override, `resolveProjectionArtifact`, `consultEnablingTool`, `cancelConsultation`.
- `src/farmbench/tools/registry/consultation.ts`: `manage_consultation` and `request_consultation` alias.
- `src/farmbench/tools/registry.ts`: alias registration.
- `src/farmbench/engine/finance-system.ts`: Night caller.
- `src/farmbench/engine/lender.ts`: `LENDER_PACKAGE_DOCUMENTS`, `lenderPackageStatus`, `lenderReviewWindowOpen`, `LENDER_FILED_DOC_PREFIX`, `lenderFiledDocuments`.
- `src/farmbench/tools/registry/finance-credit.ts`: `file_lender_package` and projection artifact resolution.
- `src/farmbench/engine/tax.ts`: `TAX_ELECTION_PREFIX`, `TAX_FILED_PREFIX`, `taxElectionState`, `applyTaxElection`.
- `src/farmbench/tools/registry/finance-tax.ts`: `set_tax_election`, `file_tax_return`.
- `src/farmbench/engine/finance/tax-audit-night.ts`: `tax_filed` consumer.
- `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/scoring.ts`.
- `src/farmbench/engine/reputation.ts`: no accountant counterparty.
- `src/farmbench/engine/state/invariants-extra.ts`: `assertConsultationState`.
- `lat.md/providers.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/information-programs.md`, `lat.md/compliance-trade.md`.

## Not verified

- Runtime dispatch, reply timing and the advice draw.
- Any economic outcome (20,000c fee vs lender-term or tax benefit).
- Whether a seeded 365-day run reaches a terminal state without a harness fault.

## Environment

- Workspace `/workspace/farmer-bench` readable throughout; no EIO was encountered on the paths read.
- Only files under `prompt_results/entity-readiness/contractors/accountant/` were written.

## Evidence classes

source-verified: all findings and stage claims. committed-artifact: `lat.md/*`. runtime-probed: none. historical: prior S-01/S-03/S-04 notes (re-checked in source).
