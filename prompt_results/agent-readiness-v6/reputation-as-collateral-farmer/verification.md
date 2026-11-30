# Verification — Reputation-as-collateral farmer

Re-run 2026-11-28; current source commit `b170effbbb0f7473ba89e2949e8633039fece41e`. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Documents read (committed-artifact)

`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`, `lat.md/community-welfare.md`, `lat.md/compliance-trade.md`, `lat.md/marketing-channels.md`, `lat.md/events-markets.md`, `lat.md/engine-support.md`, `lat.md/finance.md`, `lat.md/scoring.md`, root `README.md`, root `CHANGELOG.md`.

## Source modules read or symbol-inspected (source-verified)

`tools/registry.ts#TOOL_REGISTRY/#availableToolsForState/#providerVisibleTools/#exportToolSchemas`; `runner/tool-validation.ts#validateToolArgs`; `tools/registry-types.ts#normalizeToolArgKeys`; `runner/dispatcher.ts#invokeTool`; `engine/reputation.ts#counterpartyReputationMultipliers:183`, `#reputationPriceMultiplier:106`, `#reputationTermsMultiplier:112`, `#reputationServiceFeeMultiplier:124`, `#adjustReputation:199`, `#recordDefaultReputation:255`; `engine/buyer-standing.ts#buyerStandingKey:31`, `#regulatorComplianceFactor:63`, `#getBuyerStanding:81`, `#buyerStandingBlock:129`; `engine/market-system.ts:1064`, `:1145`; `engine/consultation.ts#requestConsultation:389-403`, `#vetConsultStanding:1393`, `#nutritionistConsultStanding:1402`, `#cropConsultantStanding:1416`; `tools/registry/consultation.ts:203-212`; `tools/registry/market-channels.ts:141`, `:728`; `engine/commercial-helpers.ts#contractorRate:16`; `engine/contractor-capacity.ts:483`.

## Method

Traced `TOOL_REGISTRY` → provider-visible schemas → `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → observation → ledger/NAV → invariants with direct reads. Confirmed the fee gap by comparing the three standing readouts to the single vet-only multiplier branch and checking `contractorRate` has no reputation parameter.

## Evidence classes used

- **source-verified** for every trace and the REP-01 status.
- **committed-artifact** for design docs and root README/CHANGELOG.
- **historical** for older audit folders used only as leads.
- No **runtime-probed** evidence.

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run; terminal state and profitability are not runtime-probed.
- REP-01 needs an authorized probe that books nutritionist/agronomist consults at high standing before closure.

## Caveat

Source snapshot only. Other agents may edit source in parallel; no source, test, config, catalog, golden artifact or `lat.md/` file was modified.

## Renewal verification

Renewed 2026-11-30 by direct source reads only. No runtime provider, fixed-seed dispatcher probe, `bun test`, or full suite was run. Exact reads used: symbol-name greps across `src/farmbench/**/*.ts` for `requestConsultation`, `reputationServiceFeeMultiplier`, `counterpartyReputationMultipliers`, `buyerStandingBlock`, `regulatorStandingView`; targeted file reads of the handler/engine sites named in [findings-and-fixes.md](findings-and-fixes.md); registry provider-visibility via `src/farmbench/tools/registry.ts#TOOL_REGISTRY`/`providerVisibleTools`/`exportToolSchemas`; read `lat.md/remediation-state.md`, root `README.md` and `CHANGELOG.md` as committed-artifact context. All renewed status claims are source-verified; runtime behavior is not re-probed.
