# Verification — Non-crop-asset-insurance farmer

Re-run 2026-11-28; current source commit `b170effbbb0f7473ba89e2949e8633039fece41e`. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Documents read (committed-artifact)

`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`, `lat.md/information-programs.md`, `lat.md/enterprise-economics.md`, `lat.md/finance.md`, `lat.md/events-markets.md`, `lat.md/scoring.md`, root `README.md`, root `CHANGELOG.md`.

## Source modules read or symbol-inspected (source-verified)

`tools/registry.ts#TOOL_REGISTRY/#availableToolsForState/#providerVisibleTools/#exportToolSchemas`; `runner/tool-validation.ts#validateToolArgs`; `tools/registry-types.ts#normalizeToolArgKeys`; `runner/dispatcher.ts#invokeTool`; `engine/non-crop-insurance.ts#nonCropPremiumCents:17`, `#coinsurancePayoutCents:35`, `#coinsurancePenaltyFactor:67`, `#deductiblePayoutCents:83`, `#claimNoticeMet:103`, `#claimPayoutCents:118`, `#policyActive:156`, `#nonCropLapsedYear:188`, `#nonCropReEnrolledYear:207`, `#renewalPremiumCents:236`, `#underwriterInspection:264`, `#deriveNonCropLossCents:537`, `#resolveNonCropLoss:608`; `tools/registry/insurance.ts#insuranceToolEntries:62`, `:764`, `:989-995`, `:1045`, `:1067-1113`, `:1130-1195`; `engine/finance/insurance-night.ts`; `engine/observe-alerts.ts:634`; `engine/state/invariants-insurance.ts:97`; `public/engine.ts:873`.

## Method

Traced `TOOL_REGISTRY` → provider schemas → `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → Night → observation → ledger/NAV → invariants with direct reads. Confirmed INS-01 by following `lossDay` from the caller argument to `claimNoticeMet` and noting `reportedDay` is forced to current day. Confirmed INS-02 by grepping every reference to `underwriterInspection` in `src/` and `tests/`.

## Evidence classes used

- **source-verified** for every trace and both finding statuses.
- **committed-artifact** for design docs and root README/CHANGELOG.
- **historical** for older audit folders used only as leads.
- No **runtime-probed** evidence.

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run; terminal state and profitability are not runtime-probed.
- Both findings require an authorized probe (late claim and upkeep-debt renewal) before closure.

## Caveat

Source snapshot only. Other agents may edit source in parallel; no source, test, config, catalog, golden artifact or `lat.md/` file was modified.

## Renewal verification

Renewed 2026-11-30 by direct source reads only. No runtime provider, fixed-seed dispatcher probe, `bun test`, or full suite was run. Exact reads used: symbol-name greps across `src/farmbench/**/*.ts` for `claimNoticeMet`, `noticedLossDay`, `underwriterInspection` (0 callers), `indemnityCentsFromPolicy`; targeted file reads of the handler/engine sites named in [findings-and-fixes.md](findings-and-fixes.md); registry provider-visibility via `src/farmbench/tools/registry.ts#TOOL_REGISTRY`/`providerVisibleTools`/`exportToolSchemas`; read `lat.md/remediation-state.md`, root `README.md` and `CHANGELOG.md` as committed-artifact context. All renewed status claims are source-verified; runtime behavior is not re-probed.
