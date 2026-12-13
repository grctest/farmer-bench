# Verification - tax-aware farmer

## Fixed setup

| Item | Value |
| --- | --- |
| Seed | `42` (recorded setup; no run executed) |
| Ruleset | `realism_v1` |
| Opening scenario | "standard diversified farm" via `buildStartingState` |
| Horizon | 365 days |
| Date of audit | 2026-12-13 |

## Evidence classes

- **source-verified** - read from current source at the cited symbol (all findings).
- **committed-artifact** - dated repo artifacts read but not treated as current proof (prior reports).
- **runtime-probed** - none. No fixed-seed dispatcher probe was authorized; runtime behavior is **not re-probed**.
- **historical** - prior reports (TAX-01/03/04) consulted after the source pass, for ID preservation only.

## Source map read

- Registry/dispatch: `src/farmbench/tools/registry.ts` (`TOOL_REGISTRY:787`, `mutationToolArgKeys:347-368`, `availableToolsForState:955-979`, `providerVisibleTools:986-988`, `exportToolSchemas:1052-1114`), `src/farmbench/tools/input-schema-fallbacks.ts` (`TOOL_ARG_KEYS_BY_NAME:303-331`, `fallbackArgKeysFor:1411-1430`), `src/farmbench/tools/registry-types.ts` (`normalizeToolArgKeys:358-406`), `src/farmbench/runner/tool-validation.ts` (`validateToolArgs:286-351`), `src/farmbench/runner/dispatcher.ts` (`invokeTool:924`, `invokeToolCore:1008`).
- Tax tools: `src/farmbench/tools/registry/finance-tax.ts`, `finance-filings.ts`, `finance.ts`, `observe.ts` (`get_tax_status:1764-1782`).
- Tax engine: `src/farmbench/engine/tax.ts` (all exported symbols), `calibrated-finance.ts`, `property-tax.ts`, `parcel-transfers.ts`, `finance/transfers-night.ts`, `finance/lending-night.ts`, `finance/tax-audit-night.ts`, `finance/obligations-night.ts`.
- Ledger/reports: `src/farmbench/engine/ledger.ts` (`closePeriod:554-601`), `financial-report.ts`.
- Capital paths: `src/farmbench/tools/registry/machinery.ts` (buy/sell), `structures.ts`, `leases.ts`, `inputs.ts`.
- Invariants/scoring: `src/farmbench/engine/state/invariants.ts`, `scoring.ts`.
- Docs: `lat.md/finance.md`, `finance-night.md`, `machinery-labor.md`, `land-water.md`, `scoring.md`, `invariants.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `tool-domains.md`, `README.md`, `CHANGELOG.md`. `lat.md/agent-readiness.md`, `remediation-state.md` and `code-quality-improvements.md` do not exist in this checkout; `lat search` returned no results (semantic search unavailable), so direct reads and `grep` were used.

## Verified (source)

- Registration, phases and readouts of the tax tools; `set_tax_election` presence and semantics.
- Basis recording from purchase memos, including the double key.
- Annual deduction repetition and the prepaid-cap deduction.
- Filing window, once-per-year guards, prepayment/refund/payable settlement, unsupported-deduction assessment.
- Underpayment penalty Night path, extension memo, property-tax accrual and installments, capital-gain classification with holding-period gate.
- Period close zeroing income accounts and the resulting tax measurement effect.
- Statement tools and their engine callers.

## Not verified in this batch

- Any runtime behavior (dispatcher acceptance, seeded audit outcomes, 365-day tax economics) - **not re-probed**.
- No test suite or check chain was run (workspace rules); test files were not executed.
- `lat check` was not run; no `lat.md/` edits were made.

## Queries run

- `lat search` -> no results (no semantic key); direct reads and `grep` for `stateDerivedTaxPosition`, `taxElectionState`, `applyTaxElection`, `recordPurchaseBasis`, `recordedPurchaseBasisCents`, `section179DeductionCents`, `bonusDepreciationPct`, `prepaidInputCapCents`, `postTaxDepreciationNight`, `postUnderpaymentPenalty`, `postLandSaleGain`, `applyPendingAssetSaleGains`, `applyPropertyTax`, `closePeriod`, `pay_estimated_tax`, `file_tax_return`, `set_tax_election`.
- Python one-liners reading `src/farmbench/tools/input-schema-fallbacks.json` (data inspection only).

## Environment limitations

- None observed: the workspace mount was readable; no EIO retries were needed.
- Semantic search unavailable (no API key); tooling limitation, not a source finding.

## Deliverable set

`README.md`, `01-orientation.md`, `02-elections.md`, `03-capital-timing.md`, `04-filings.md`, `05-property-tax-gains.md`, `06-year-end.md`, `07-profit.md`, `findings-and-fixes.md`, `verification.md`.
