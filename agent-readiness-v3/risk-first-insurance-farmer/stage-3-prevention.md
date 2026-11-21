# Stage 3 — Prevention

Can the agent keep upkeep, payroll, tax, lender covenants and security current?

## Intended behavior

`lat.md/enterprise-economics#Enterprise economics#Upkeep, insurance, and lending` says deferred upkeep accrues via `applyUpkeepDeferredAccrual` and lender covenants price slow-moving obligations. `lat.md/finance#Finance and capital#Obligations, tax, and bankruptcy` covers tax filings and the payable wall; `lat.md/tool-catalog#Tool catalog#Money and risk` lists the finance, credit and filings tool groups. A defensive farmer must be able to clear, not just accumulate, upkeep debt and keep payables paid.

## What works now

- `complete_upkeep` now exists (v1/v2 RF-6 FIXED): registered in `src/farmbench/tools/registry/finance.ts:783-851`, phase `M/A/E`, calling `completeUpkeepItem` (`src/farmbench/engine/upkeep.ts#completeUpkeepItem`) and posting real labour and materials cost to `repairs`/`labor`/`cash`. A seed-1 probe returned `NOT_FOUND` for a bogus `itemId`, confirming a live handler rather than a missing tool.
- `defer_upkeep` is present (`registry/finance.ts:612`), and `get_upkeep` exposes the deferred ledger under the realism ruleset.
- `project_cash_flow`, `get_upcoming_obligations`, tax filings and `get_fsa_payment` are exposed; the high-severity payable-wall alert is published in observation (`src/farmbench/engine/observe.ts:1074-1076`).
- Security controls, patrols and `buy_ppe` are registered (`src/farmbench/tools/registry/farm-security.ts#farmSecurityToolEntries`, `registry/inputs.ts`). `pay_payroll` is present but phase-gated: the probe called it while the session was in `reflection` and received `PHASE_NOT_ALLOWED` with `enablingTool: 'hire_worker'` — a reflection-phase gate, not a missing tool (see RF-16, now fixed for reads).
- Domain rejection codes that prevention tools return now surface as `rejected` rather than `error` (`src/farmbench/tools/registry-types.ts#toolStatusForCode`, `src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES`), improving agent feedback.

## What is broken / still missing now

- The newly added `complete_upkeep` tool is missing from the generated per-tool fallback schemas (NEW RF-18): `TOOL_ARG_KEYS_BY_NAME` has no `complete_upkeep` entry (`src/farmbench/tools/input-schema-fallbacks.json`), so the provider-facing schema built by `fallbackInputSchema` (`src/farmbench/tools/registry.ts:234-246`) lacks `itemId` and marks `additionalProperties: false`. A schema-driven provider cannot supply the item to complete even though the dispatcher handler works.
- There is still no covenant read tool: lender covenant state is evaluated in `src/farmbench/engine/lender.ts#checkLenderCovenants` but not surfaced by an agent-facing tool, so a defensive farmer cannot see a breach coming.
- Mutation tools in general are unavailable during the reflection phase until `end_day`; that is intentional, but the provider cheat-sheet must make the `end_day` resolution explicit.

## Exact fixes

- Add `complete_upkeep` to `src/farmbench/tools/input-schema-fallbacks.json` with `itemId` (and regenerate the schema artifacts).
- Add a `get_lender_covenant_status` tool in `src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries` returning `checkLenderCovenants`/`covenantRemedy` output, and a matching lever in `PROFIT_OPPORTUNITIES`.
- Document the reflection-phase `end_day` resolution in the provider prompt cheat-sheet (`lat.md/providers#Prompt module`).
