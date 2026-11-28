# Frost-chain farmer — agentic readiness (v2 re-audit)

**Verdict: Partially ready — kill/grade/arming/buffer mechanics exist, but frost is dormant in the example year and arming has no forecast lead time or capacity bound.**

Lens: The full frost chain — stand kill, harvest-grade gates, forecast arming, protection capacity and a structural buffer. Persona: an AI agent playing a fixed-seed (`"1"`) 365-day season through the public tool surface, with no live model provider. This is a **source-first re-audit against the current tree**: every section-4 symbol was opened and its callers traced. Evidence tags: `[source-verified]` = direct file/symbol read; `[runtime-probed]` = probe executed with Node 26 type-stripping (no `bun` binary); `[committed-artifact]` = checked-in reference/golden file. No source, tests, config, `lat.md/`, prompts, or golden/reference artifacts were modified.

## Stage index

- [stage-1-orientation.md](stage-1-orientation.md) — Tender crops/stage visible; forecast night lows not composed.
- [stage-2-planting-gate.md](stage-2-planting-gate.md) — Gate reachable and applies the structural buffer.
- [stage-3-stand-kill.md](stage-3-stand-kill.md) — Kill is a real factor that mutates the stand, but dormant on the audit seed.
- [stage-4-harvest-grade-gate.md](stage-4-harvest-grade-gate.md) — Gate omits the structural buffer that other stages apply.
- [stage-5-forecast-arming.md](stage-5-forecast-arming.md) — Arming has no forecast lead time despite "next night" wording.
- [stage-6-capacity-and-buffer.md](stage-6-capacity-and-buffer.md) — Buffers are bounded/real; protection has no capacity limit.
- [stage-7-profit.md](stage-7-profit.md) — All seeds unprofitable; counterfactual is a synthetic yield injection.

## Key design docs

`lat.md/crops.md#Planting timing and weather losses`, `lat.md/weather.md#Field weather`, `lat.md/land-water.md`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tool-catalog.md`, root `README.md`.

## Key symbols

`timing-curves.ts#frostKillFactor`; `weather.ts#frostHarvestGate`; `water-rights.ts#FROST_TENDER_CROPS`, `#frostPlantingGate`, `#frostProtectionOutcome`; `water-operations.ts#armFrostProtection`, `#advanceWaterOpsNight`; `protected-cultivation.ts#frostBufferC`; `observe.ts#buildObservation`.

## What works (source-verified / runtime-probed)

- [source-verified] Frost survival is persisted and cannot be overwritten by a weaker guard (`water-operations.ts:333-343`).
- [source-verified] Harvest override risk is priced into lot value (`crop-completion.ts:2116-2168`) and the planting gate applies the structural buffer (`registry-work-order-planting.ts:1174-1178`).
- [source-verified] Three distinct structure buffers are real and bounded (`protected-cultivation.ts:83-96`).

## What is broken or missing for an AI agent (source-verified / runtime-probed / committed-artifact)

- [runtime-probed] 0 frost events on seed "1" and no tender-condition day after run day 31; the chain is dormant in the example year.
- [source-verified] Arming uses same-day `dailyWeather(seed, clock.day).tMinC` and targets the same day despite "next night" wording; harvest call sites omit `protectedBufferC`; no capacity bound.
- [committed-artifact] All seeds unprofitable; the counterfactual is a 160/55 bu/ac injection.

## Findings

7 current (reproducing) findings: C-01, C-02, C-03, C-04, C-05, C-06, C-07. See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings, exact file/symbol fixes, and the list of previously reported items that no longer reproduce.
