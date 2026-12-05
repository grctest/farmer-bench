# Verification — dead-stock-disposal (69)

## Hard constraints honoured

No bash/shell, tests, lint, typecheck, `lat check`, scripts, or providers.
Tools: read, glob, grep, lat_locate, write only under
`prompt_results/agent-readiness-v6/dead-stock-disposal-farmer/`.
Runtime **not re-probed**; claims source-verified / committed-artifact /
historical only. Ruleset framing: current tree is single-mode
(`README.md:13`); prompt `standard`/`realism_v1` compounding split treated
as historical and re-derived from symbols (stage 4).

## §1 reading

All Markdown directly under `lat.md/` enumerated by glob (58 files; tests/
`.cache` excluded). Prompt-named `agent-readiness.md`, `remediation-state.md`,
`code-quality-improvements.md`, `navigation.md` absent under `lat.md/` direct
(glob-verified). `README.md` + `CHANGELOG.md` read in full. Focused in-full
reads: `livestock-systems.md` (Welfare/Predation/Disposal sections),
`livestock.md`, `environmental-systems.md` via waste lat refs,
`compliance-trade.md` (Food safety), `community-welfare.md` via lat refs,
`finance-night.md` via lat refs, `finance.md` (Ledger), `tool-catalog.md`,
`tool-plumbing.md`, `tools.md`, `tool-domains.md`. Remaining §1 files
inventoried by glob only — stated deviation under the no-shell constraint.
No `plans/`/`deferred/` read.

## Source trace

Registry (`registry.ts` assembly incl. predation/animal-care/operations;
`availableToolsForState`, `providerVisibleTools`, `exportToolSchemas`) →
fallbacks (`input-schema-fallbacks.ts#fallbackArgKeysFor`) →
`normalizeToolArgKeys` (`registry-types.ts:358`) → dispatcher phase gates
(`dispatcher.ts:1143-1224`) → handlers
(`animal-care.ts#husbandry_task` incl. dispose block 618-727;
`predation.ts#manage_predation` whole file; `operations.ts#get_waste_status`)
→ engine (`livestock-husbandry.ts#disposalClock/staleDisposalClock/
disposalCompoundCharge/advanceDisposalCompounding`;
`care.ts#pairedDisposalClear/recordCareTask` cap 20;
`predation.ts#chooseDisposalMethod/DISPOSAL_METHODS/
predationIntroductionMultiplier/deadStockDisposalGate/advancePredationNight`;
`waste-system.ts#deadStockDeadlineHours/advanceWasteNightTick/
sampleWasteDutiesForInspection/wasteInspectionOutcome`;
`automation.ts#advanceWasteInspectionNight/runNightAutomations`;
`finance/lifecycle-night.ts#disposalCompoundingNight`;
`finance-system.ts` composer; `livestock-tick.ts` death movements +
introduction multiplier) → observation (`observe-views.ts:1076-1107`,
`foundation.ts` preview) → ledger (`postLedgerEntry`/`payCost`/`applyEffects`
call sites) → scoring/invariants (`livestock-sale-gate.ts:608-625`;
`invariants-livestock.ts#assertPredationState` via lat/grep;
`invariants-waste.ts` via lat).

Caller greps (grep-verified): `enableDisposalCompounding` (1 hit, declaration),
`pairedDisposalClear` (care def; husbandry ×2, predation ×2),
`sampleWasteDutiesForInspection` (def + outcome internal),
`advanceWasteNightTick` (lending-night caller), `runNightAutomations`
(scheduler caller), `predationIntroductionMultiplier` (tick caller).

## Limits

1. Night pass **ordering** between finance composer and scheduler automations
   traced by call sites, not by executed tick; double-charge claim is
   source-structural (two live callers, disjoint stamps), runtime frequency
   not probed.
2. `invariants-waste.ts#assertWasteState` and finance-night lat sections were
   grep/lat-verified rather than read in full.
3. Second-cycle completion source-traced (new movement ids charge again);
   365-day terminal state not runtime-probed.
4. Minified schema JSON admission for `method`/`disposalMethod` keys not
   directly readable (single-line record >64KiB via allowed grep); handler
   acceptance is source-verified, provider-schema admission unverified.
5. No `lat check` run (hard constraint).
