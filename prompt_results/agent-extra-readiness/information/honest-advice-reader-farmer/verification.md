# Verification and evidence log

Re-derived 2026-12-28 against the current `src/` and `lat.md/` tree.

## Evidence classes

| Class | Meaning |
|---|---|
| `source-verified` | Symbol/file resolves and its live-caller chain was traced in `src/` |
| `runtime-probed` | Fixed-seed `--seed 1` run through `createRun` + `createSession` / dispatcher or the real tool handler |
| `doc-only` | Documentation claim not independently executable |

## Source anchors (all resolve)

| Anchor | File present | Symbol present | Live caller |
|---|---|---|---|
| `src/farmbench/engine/info-network.ts#adviceObservation` | yes | yes | `info-advice.ts:636,830`; `market-advice.ts:420` |
| `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES` | yes | yes | `info-advice.ts:394`; `observe.ts:5730` |
| `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` | yes | yes | `tools/registry.ts:145,223` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | `tools/registry/observe.ts` `get_observation` |
| `src/farmbench/tools/input-schema-fallbacks.ts` (get_advice entries) | yes | yes | `:190,1559` |
| `src/farmbench/engine/state/invariants-extra.ts#assertAdviceState` | yes | yes | `assertStateInvariants` → dispatcher `:1660` |

### Helper heartbeats (docs named)

`adviceObservation`, `adviceSource`, `adviceBiasScore`, `adviceConflictDiscount`, `adviceQualityMultiplier`, `adviceQuestionFit`, `rumourReliability`, `seededBriefingRumours`, `clampRumourDraw`, `rumourItem`, `RUMOUR_RELIABILITY`, `knowledgeFlagReduction`, `adjustedRiskRate`, `FARM_EVENT_OFFERS`, `attendEvent`, `adviceAlerts`, `MIN_ADVICE_ERROR_BAND_MULTIPLIER`, `dealerEquipmentRecommendation` all have live callers in `src/`.

Zero-caller finding: `rumourTruthRate` (`info-network.ts:157`) is a deprecated alias only re-exported via `public/engine.ts:844` / `public/engine-misc.ts:94`; no internal caller.

## lat.md references

| Reference | Resolved | Used in |
|---|---|---|
| `lat.md/information-programs.md#Advice and rumours` | yes | 03, 04, 07 |
| `lat.md/providers.md#Fidelity and perturbation` | yes | method / scope |
| `lat.md/tools.md` (observation project) | yes | 01 |
| `lat.md/scheduler.md#Settlement and Night` | yes | 04, 05 |
| `lat.md/marketing-channels.md` (advice settlement bounds) | yes | 07 |

## Fixed-seed runtime probes (`--seed 1`)

| Probe | What it ran | Key result |
|---|---|---|
| `/tmp/probe-advice-seed1.ts` | `createRun({seed:'1'})` + dispatcher `get_observation`, `get_advice` (no source / price) | `get_advice` available; `OK`; price obs `454.54 ± 170.5`; source list 8 |
| `/tmp/probe-advice-seed1b.ts` | dispatcher weather reads with `extension_bulletin` + observation before/after | before: no `info` slice; after: 8 sources; `cold` truth 2, `coldIndex` 2, `forecast.point.tMinC` 2, obs 1.65; `storm` truth false, topicData false |
| `/tmp/probe-paid-weather.ts` | dispatcher `paid_weather_service` × 5 weather topics | all return `VALIDATION_ERROR` "weather advice request is invalid" |
| `/tmp/probe-advice-settlement.ts` | dispatcher price advice → `advanceAdviceNight` → `get_advice signalRef` | delivered signal has no truth; read-back `454.54 ± 170.5`; `truthObservedAt` = date |
| `/tmp/probe-advice-season-direct.ts` | 365 days × `get_advice` handler (`extension_bulletin/cold`) | `coldIndex === truth` 365/365; `forecast.point.tMinC === truth` 365/365; `observation.value === truth` 3/365 |

**Probe limitation recorded honestly:** a literal 365-day `advance_one_day` dispatcher loop was attempted and measured at ~25 s per day (one `advance_one_day` call after a 1.2 s `createRun`), so it was not run to completion in this environment. The 365-day evidence above is the real advice handler invoked for every day with the seed-1 clock, combined with day-1 dispatcher probes that exercise the same chain. Evidence class remains `runtime-probed`.

## Summary

- Anchors checked: 6 file/symbol anchors + 18 helper symbols; 0 missing.
- Zero-caller symbols: 1 (`rumourTruthRate`).
- lat.md references unresolved: 0.
- Runtime findings: F1 (truth disclosure), F2 (weather source invariant), F3 (orientation gap).
