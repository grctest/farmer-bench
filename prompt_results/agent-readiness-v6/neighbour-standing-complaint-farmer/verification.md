# Verification — Neighbour-standing complaint farmer

Re-run 2026-11-28; current source commit `b170effbbb0f7473ba89e2949e8633039fece41e`. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Documents read (committed-artifact)

`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`, `lat.md/community-welfare.md`, `lat.md/crop-operations.md`, `lat.md/marketing-channels.md`, `lat.md/finance.md`, `lat.md/scoring.md`, `lat.md/state-model.md`, `lat.md/invariants.md`, root `README.md`, root `CHANGELOG.md`.

## Source modules read or symbol-inspected (source-verified)

`tools/registry.ts#TOOL_REGISTRY/#availableToolsForState/#providerVisibleTools/#exportToolSchemas`; `runner/tool-validation.ts#validateToolArgs`; `tools/registry-types.ts#normalizeToolArgKeys`; `runner/dispatcher.ts#invokeTool`; `engine/community.ts#driftComplaintRisk:571`, `#recordNeighbourComplaint:516`, `#neighbourSaleBlock:325`, `#resolveDonationLot:262`, `#deriveDonationTransferId:253`, `#applyCommunityComplaintEvents:1081`, `#resetFoodBankIntake:279`, `#communityAlerts:1182`; `engine/crop-interventions.ts:294-327`; `engine/finance/lifecycle-night.ts:24-29`; `tools/registry/community.ts#communityToolEntries:285`, `#donate:1194`, `#commitDonation:218`, `#respond_to_complaint:1516`, `#get_drift_risk:1629`, `:451`, `:822`, `:1269`; `engine/markets.ts#spotQuoteForLot:721`; `engine/direct-channels.ts#directPremiumPct:92`; `engine/state/invariants-community.ts`.

## Method

Traced `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → Night (`lifecycle-night.ts`) → observation → ledger/NAV → invariants using direct reads and symbol searches. Helper-only functions with no live caller were not counted as implemented loops. The co-op bypass was confirmed by comparing all three `neighbourSaleBlock` call sites and checking that `spotQuoteForLot` does not re-apply the block.

## Evidence classes used

- **source-verified** for every registry/handler/engine/Night/settlement/invariant trace and the NSC-01 status.
- **committed-artifact** for design docs and root README/CHANGELOG.
- **historical** for older audit folders used only as leads.
- No **runtime-probed** evidence: no dispatcher probe, test, check chain, script, CLI run or live provider was executed.

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run was executed; terminal state, NAV and profitability are not runtime-probed.
- NSC-01 requires an authorized fixed-seed probe with a held grain lot before closure.

## Caveat

Source snapshot only. Other agents may edit source in parallel; no source, test, config, catalog, golden artifact or `lat.md/` file was modified. A source-only audit cannot assert dispatcher success or persona profitability.

## Renewal verification

Renewed 2026-11-30 by direct source reads only. No runtime provider, fixed-seed dispatcher probe, `bun test`, or full suite was run. Exact reads used: symbol-name greps across `src/farmbench/**/*.ts` for `neighbourSaleBlock`, `driftComplaintRisk`, `recordNeighbourComplaint`, `resolveDonationLot`, `deliver_to_coop`; targeted file reads of the handler/engine sites named in [findings-and-fixes.md](findings-and-fixes.md); registry provider-visibility via `src/farmbench/tools/registry.ts#TOOL_REGISTRY`/`providerVisibleTools`/`exportToolSchemas`; read `lat.md/remediation-state.md`, root `README.md` and `CHANGELOG.md` as committed-artifact context. All renewed status claims are source-verified; runtime behavior is not re-probed.
