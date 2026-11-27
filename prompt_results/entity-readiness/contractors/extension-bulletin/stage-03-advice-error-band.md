# Stage 7: Advice generation and error band — extension bulletin

**Stage verdict: Partially functional.** A seeded noisy observation is shaped by the published accuracy/bias and floored at the 0.15 band multiplier.

Evidence classes: source-verified = direct read of current src/ symbol; committed-artifact = dated repository artifact; historical = prior audit; runtime-probed = only if a fixed-seed dispatcher probe was actually run (none were run here). All claims below are source-verified unless marked otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Public tool/action + schema | src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries :201-631 / src/farmbench/tools/registry.ts#exportToolSchemas | source-verified | Schema: `inputSchema` admits `action`, `adviceReadId`, `read_id`, `signalRef`, `source`, `sourceId`, `source_id`, `topic`, crop/field/lot/machine/order/worker/work_order ids and year/day ranges (`src/farmbench/tools/registry/info-advice.ts:213-237`). |
| Registration + availability | src/farmbench/tools/registry/info-advice.ts:201-211; src/farmbench/tools/registry.ts:49,135 | source-verified | one entry, phase *, provider-visible; no hidden predicate |
| Handler / mutation | src/farmbench/tools/registry/info-advice.ts:240-629 | source-verified | see trace |
| Night / settle | src/farmbench/engine/finance-system.ts:146; src/farmbench/engine/tick.ts:80-106; src/farmbench/engine/ledger.ts:140-199 | source-verified | advanceAdviceNight and balanced ledger posting |
| Fidelity chain | src/farmbench/tools/registry/info-advice.ts:430-454; src/farmbench/engine/info-network.ts:376-384,531-542 | source-verified | sensor × subscription × adviceQuality × adjustedRiskRate, floored at 0.15 |
| Band floor | src/farmbench/engine/info-network.ts:276,335-344 | source-verified | MIN_ADVICE_ERROR_BAND_MULTIPLIER=0.15 |

## Complete end-to-end trace

- Registration: single `get_advice` entry `src/farmbench/tools/registry/info-advice.ts:201-631` merged into `TOOL_REGISTRY` at `src/farmbench/tools/registry.ts:49,135`; phase `*`, domain `observe`, `readOnly:false`.
- Schema: `inputSchema` admits `action`, `adviceReadId`, `read_id`, `signalRef`, `source`, `sourceId`, `source_id`, `topic`, crop/field/lot/machine/order/worker/work_order ids and year/day ranges (`src/farmbench/tools/registry/info-advice.ts:213-237`).
- Availability: `availableToolsForState` imposes no source-specific predicate; the handler's cash, owner-hour and topic guards are the only gates.
- `publishedForecast` tightens forecast intervals (`src/farmbench/tools/registry/info-advice.ts:153-178`).
- Topic data (storm/frost/heat/basis/hta/options) is returned for the agent but has no downstream gate except price.
- Observation: retained reads and pending requests published by `src/farmbench/engine/observe.ts:2391-2401`; delivered signal by `src/farmbench/engine/observe-views.ts:1242`; alert paths in `observe-alerts.ts:1744`.
- Invariants: `assertAdviceState` (`src/farmbench/engine/state/invariants-extra.ts:1191-1254`) caps duplicate keys/pending requests at 24; `assertStateInvariants` (`state/invariants.ts`) is called by `runTick` (`src/farmbench/engine/tick.ts:102-104`).

## Findings at this stage

### ADV-03 — Low: Accuracy/bias and the 0.15 band floor are respected but originate in a fixed table

Evidence: `adviceObservation` scales noise by `1 - accuracy` and floors the published band with `MIN_ADVICE_ERROR_BAND_MULTIPLIER` (`src/farmbench/engine/info-network.ts:276,315-354`); caller-supplied accuracy is ignored.

Fix: No code fix; add a regression that a forged `accuracy` argument cannot change the returned band.

Regression (+): A caller passes `accuracy=1`; the published band still uses 0.78.

Regression (-): A caller passes a negative owner-hours value; no negative charge is produced.


Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat requires a 730-day horizon to reach its year_offset=1 harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not treated as proof of entity viability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime behavior is NOT re-probed.
