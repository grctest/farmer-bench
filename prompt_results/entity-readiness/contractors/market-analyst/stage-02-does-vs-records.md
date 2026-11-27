# Stage 2: What it actually does versus what it only records — market analyst

**Stage verdict: Partially functional.** A fresh price signal changes a real sale; every other advertised analyst topic is advisory-only.

Evidence classes: source-verified = direct read of current src/ symbol; committed-artifact = dated repository artifact; historical = prior audit; runtime-probed = only if a fixed-seed dispatcher probe was actually run (none were run here). All claims below are source-verified unless marked otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Public tool/action + schema | src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries :201-631 / src/farmbench/tools/registry.ts#exportToolSchemas | source-verified | Schema: `inputSchema` admits `action`, `adviceReadId`, `read_id`, `signalRef`, `source`, `sourceId`, `source_id`, `topic`, crop/field/lot/machine/order/worker/work_order ids and year/day ranges (`src/farmbench/tools/registry/info-advice.ts:213-237`). |
| Registration + availability | src/farmbench/tools/registry/info-advice.ts:201-211; src/farmbench/tools/registry.ts:49,135 | source-verified | one entry, phase *, provider-visible; no hidden predicate |
| Handler / mutation | src/farmbench/tools/registry/info-advice.ts:240-629 | source-verified | see trace |
| Night / settle | src/farmbench/engine/finance-system.ts:146; src/farmbench/engine/tick.ts:80-106; src/farmbench/engine/ledger.ts:140-199 | source-verified | advanceAdviceNight and balanced ledger posting |
| Grounded truth | src/farmbench/engine/market-advice.ts#adviceTopicTruth :213-284 | source-verified | seven grounded topics; price can reach a sale, others only produce a memo |
| Decision consumer | src/farmbench/tools/registry/markets-tool-sell-spot.ts:129-155,568-575 | source-verified | sell_spot consumes only `topic=price` signals through the capped multiplier |

## Complete end-to-end trace

- Registration: single `get_advice` entry `src/farmbench/tools/registry/info-advice.ts:201-631` merged into `TOOL_REGISTRY` at `src/farmbench/tools/registry.ts:49,135`; phase `*`, domain `observe`, `readOnly:false`.
- Schema: `inputSchema` admits `action`, `adviceReadId`, `read_id`, `signalRef`, `source`, `sourceId`, `source_id`, `topic`, crop/field/lot/machine/order/worker/work_order ids and year/day ranges (`src/farmbench/tools/registry/info-advice.ts:213-237`).
- Availability: `availableToolsForState` imposes no source-specific predicate; the handler's cash, owner-hour and topic guards are the only gates.
- Observation produced by `adviceObservation` (`src/farmbench/engine/info-network.ts:315-354`) with seeded noise (`src/farmbench/tools/registry/info-advice.ts:465-487`).
- Immediate read is explicitly `decisionUsable:false`; only a delivered price signal can move a sale (`src/farmbench/tools/registry/info-advice.ts:598-607`).
- Observation: retained reads and pending requests published by `src/farmbench/engine/observe.ts:2391-2401`; delivered signal by `src/farmbench/engine/observe-views.ts:1242`; alert paths in `observe-alerts.ts:1744`.
- Invariants: `assertAdviceState` (`src/farmbench/engine/state/invariants-extra.ts:1191-1254`) caps duplicate keys/pending requests at 24; `assertStateInvariants` (`state/invariants.ts`) is called by `runTick` (`src/farmbench/engine/tick.ts:102-104`).

## Findings at this stage

### ADV-01 — High: Basis / HTA / options / supply-shock / buyer-reputation advice cannot change any settlement

Evidence: `adviceTopicTruth` grounds all seven topics (`src/farmbench/engine/market-advice.ts:213-284`), but `adviceSalePriceMultiplier` returns 1 unless `signal.topic === 'price'` (`src/farmbench/engine/market-advice.ts:442-447`); `sell_spot` only appends a memo for other topics (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:148-155`) and applies the multiplier at `:568-575`. No HTA/basis contract tool consumes a delivered signal.

Fix: Add topic-specific settlement bridges in `src/farmbench/engine/market-advice.ts` (e.g. `adviceBasisLockDecision`, `adviceHtaDecision`) consumed by the HTA/basis contract tools, or publish `advisoryOnly: true` in `get_advice` data for every non-price topic.

Regression (+): A fresh basis/HTA signal referenced by a contract tool changes settled terms and the ledger memo names the signal.

Regression (-): An options-topic signal with an extreme value leaves the spot/contract quote unchanged and no cash moves.


Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat requires a 730-day horizon to reach its year_offset=1 harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not treated as proof of entity viability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime behavior is NOT re-probed.
