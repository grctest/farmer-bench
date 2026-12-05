# 49 verification — manual, runtime NOT re-probed

No bash/tests/lint/`lat check`/providers run (hard constraint). Seed `--seed 1`, ruleset (single, README `README.md:13`), opening scenario (not instantiated) and 365-day horizon are recorded context only; no dispatcher probe was authorized/executed. Claims are source-verified unless labelled committed-artifact/historical.

## Plumbing chain traced (source-verified)
`TOOL_REGISTRY` `tools/registry.ts:584` (duplicate throw `:645`) → `providerVisibleTools` `:771` / `exportToolSchemas` `:837` → `availableToolsForState` `:745` (`mix_tmr` livestock-gated `:739`) → `normalizeToolArgKeys` `registry-types.ts:358` → `validateToolArgs` `runner/tool-validation.ts:106` → `invokeTool` `runner/dispatcher.ts:967,1362` → `manageLivestock`/`feedLivestock`/`mix_tmr`/`waterLivestock` → engines (`livestock-ration.ts`, `livestock-husbandry.ts#herdDiscipline:173`, `livestock-tick.ts#advanceHerdForTick:717`, `livestock.ts#createLivestockSystem:362`+`updateLivestock:193`) → `buildObservation` (`engine/observe.ts:2965`), `herdDecisionProjection/noticeEnablingTool/namedDeadlines` (`observe-alerts.ts:3053,3392,489`) → `postLedgerEntry` (`ledger.ts:147`) → `computeNav` (`scoring.ts:782`) → `assertStateInvariants` (`state/invariants.ts:118`).

## Symbol existence / live-caller checks (grep, source-verified)
Present+lived: `SPECIES_RATIONS/TMR_COMPONENTS/evaluateRation/thermalBandsForDay/heatIntakeFactor/sizeWater/rationSwitchPenalty/assessBunkSpace` (husbandry+tick callers); `SPECIES_LIFECYCLE_BASELINES` (tick `:1482`); `SPECIES_GROWTH_CURVES/weightAtAgeKg` (cohorts/tick); reserves helpers (tick-helpers/husbandry/livestock); hazard/mineral/copper helpers (feed+followups+tick); forage symbols (`forage.ts:1223,1385,1462`, private `baleForage:908` internal only); `livestockSaleGate` at sell/sell_product/auction/processor/cull/markets outlets.
Dead/partial: `feedForGainKg` definition-only (RF49-05).

## lat.md / docs read (selective offsets per operator instruction)
`lat.md/livestock-systems.md` (Nutrition/Disease/Welfare/Housing), `lat.md/tool-plumbing.md`, `lat.md/finance.md`, root `README.md`, `CHANGELOG.md` (Unreleased v6 remediation prose). Named prompt files `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `navigation.md` do **not** exist directly under `lat.md/` (glob source-verified) — documentation drift noted, not used as evidence. `lat_locate` returned no matches for sampled section names; direct reads used instead.

## Gates summary
Exposed ✓ / Reachable ✓ / Executed ✓ / Effective ~ (RF49-01/03/06) / Observable ~ (RF49-04/05) / Settled ✓ / Repeatable~Economical not verifiable (no run).
Overall: **Partially functional**; technical **partially supported**; economic **not demonstrated**. A source-only audit cannot claim runtime success — none is claimed.
