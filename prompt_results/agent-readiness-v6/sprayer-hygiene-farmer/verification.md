# Verification — sprayer-hygiene farmer

## Method

Read the assigned prompt in full; read the non-test `lat.md/` implementation-map and focus docs plus root `README.md`/`CHANGELOG.md`; traced current `src/` from `TOOL_REGISTRY` through schema fallback, dispatcher, handlers, engine mutation, work-order booking/activation, Night inspection, observation, ledger/NAV and invariants. Prior audit reports were not used as authority; prior findings (for example the claim that `cleanSprayer` resets the whole contamination map) were re-derived and found fixed by the per-machine map in current source.

## Read list (exact paths)

- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/tool-catalog.md`, `lat.md/compliance-trade.md`, `lat.md/crop-operations.md`, `lat.md/crops.md`, `lat.md/precision-agronomy.md`, `lat.md/community-welfare.md`, `lat.md/weather.md`, `lat.md/finance.md`, `lat.md/tool-plumbing.md`, `lat.md/tool-domains.md`, `lat.md/tools.md`, `lat.md/navigation.md`
- `src/farmbench/engine/sprayer-hygiene.ts` (full), `application-constraints.ts` (`checkApplicationLabel`, `CROP_PROTECTION_LABELS`, `CROP_STAGE_LADDER`, `RESISTANCE_SAME_MODE_TRIP`, `resistanceFactorAfterSpray`), `crop-operations.ts:690-1000`, `crop-interventions.ts`, `weather.ts#driftDepositionFactor`, `community.ts`, `finance/compliance-night.ts#inspectionLotteryNight`, `agronomy-spray-efficacy.ts`, `observe.ts`, `state/invariants-extra.ts#assertSprayerHygieneState`, `scoring.ts`
- `src/farmbench/tools/registry/sprayer-hygiene.ts`, `registry-work-orders.ts#createSprayWorkOrder` (1411-1754), `work-order-label-checks.ts`, `registry/field-work-resistance.ts#sprayThresholdBlock`, `registry/field-work.ts`, `registry.ts`, `tools/input-schema-fallbacks.ts` + generated JSON
- `src/farmbench/runner/tool-validation.ts`, `tools/registry-types.ts#normalizeToolArgKeys`, `runner/dispatcher.ts#invokeTool`, `engine/state/invariants.ts`

## Evidence labels and limitations

- **source-verified**: cited lines/symbols read in the current tree; live callers verified (`crop-operations.ts:712,984,997`, `bees.ts:992,1493`, `machinery-system.ts:1614`).
- **committed-artifact**: published reference is dated scripted-driver evidence only.
- **historical**: prior audit IDs not used as authority.
- **runtime-probed**: none. No `bun test`, check chain, CLI, script, dispatcher probe or provider was run.
- No seed, rulesetId or opening scenario was executed; horizon is the nominal 365-day standard season.
- Concurrent edits produced transient `Input/output error` on some reads; affected files were retried and re-read before inclusion. Negative caller claims used repeated full-tree scans, and every symbol first reported missing was re-verified before being cited.
