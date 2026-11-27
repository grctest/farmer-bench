# Verification

Documents and symbols consulted for the liquidity-manager persona.

**Audit frame:** seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Evidence classes used

- **source-verified** — derived by direct reads of current `src/` files in this snapshot.

- **committed-artifact** — root README/CHANGELOG or published reference files; dated evidence only.

- **historical** — earlier audit folders, consulted only as leads after source analysis.

- **runtime-probed** — none; no probe was authorized or performed.

## Design documents read

- `lat.md/finance.md`
- `lat.md/finance-night.md`
- `lat.md/enterprise-economics.md`
- `lat.md/land-water.md`
- `lat.md/scoring.md`
- `lat.md/invariants.md`
- `lat.md/tool-catalog.md`
- `lat.md/tool-plumbing.md`
- `lat.md/tool-domains.md`
- `lat.md/tools.md`
- `lat.md/navigation.md`
- `lat.md/agent-readiness.md`
- `lat.md/remediation-state.md`
- `lat.md/code-quality-improvements.md`
- root `README.md`, root `CHANGELOG.md`

## Source files read / symbol-traced

- `tools/registry/finance.ts`
- `tools/registry/finance-credit.ts`
- `tools/registry/observability.ts`
- `tools/registry/observe.ts`
- `tools/input-schema-fallbacks.ts`
- `tools/registry.ts`
- `runner/tool-validation.ts`
- `runner/dispatcher.ts`
- `engine/finance.ts`
- `engine/credit.ts`
- `engine/calibrated-finance.ts`
- `engine/lender.ts`
- `engine/finance-system.ts`
- `engine/finance/lending-night.ts`
- `engine/finance/obligations-night.ts`
- `engine/financial-report.ts`
- `engine/ledger.ts`
- `engine/scoring.ts`
- `engine/state/invariants.ts`

## Checks performed

- All 46 prompt §4 symbol/file pairs exist.
- Caller search: creditDecision→finance-credit.ts:259/finance.ts:989; creditRateBps→finance.ts:1015/1176 and finance-credit.ts:308; EMERGENCY_MICRO_LOAN_CAP_CENTS→credit.ts:335; applyOverdraftDistress→lending-night.ts:165; checkLenderCovenants/covenantsNight→lending-night.ts:163/147; upcomingObligationItems→finance.ts:849/899; lienSaleGuard→15 sale/disposal call sites.
- `request_credit` ignores caller `rating` and `primePct` (finance-credit.ts:178-181); `get_credit_status` applies them only under `whatIf:true` (finance.ts:972-998).
- `project_cash_flow` sets `receivablesModeled:false` and subtracts only `upcomingObligationItems` (finance.ts:899-916).
- Night order interestAccrualNight→settlementSweepsNight→covenantsNight in finance-system.ts:142-148.

## Limits and unresolved checks

- No runtime probe of line draws, overdraft distress, covenant remedies or terminal both-NAV-bases reconciliation.
- No persona-specific 365-day solvency/profitability measurement.
