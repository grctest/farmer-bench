# Stage 2: What it actually does versus what it only records — paid weather service

**Stage verdict: Partially functional.** Weather truth is grounded and published, but no purchased forecast changes a work decision.

Evidence classes: source-verified = direct read of current src/ symbol; committed-artifact = dated repository artifact; historical = prior audit; runtime-probed = only if a fixed-seed dispatcher probe was actually run (none were run here). All claims below are source-verified unless marked otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Public tool/action + schema | src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries :201-631 / src/farmbench/tools/registry.ts#exportToolSchemas | source-verified | Schema: `inputSchema` admits `action`, `adviceReadId`, `read_id`, `signalRef`, `source`, `sourceId`, `source_id`, `topic`, crop/field/lot/machine/order/worker/work_order ids and year/day ranges (`src/farmbench/tools/registry/info-advice.ts:213-237`). |
| Registration + availability | src/farmbench/tools/registry/info-advice.ts:201-211; src/farmbench/tools/registry.ts:49,135 | source-verified | one entry, phase *, provider-visible; no hidden predicate |
| Handler / mutation | src/farmbench/tools/registry/info-advice.ts:240-629 | source-verified | see trace |
| Night / settle | src/farmbench/engine/finance-system.ts:146; src/farmbench/engine/tick.ts:80-106; src/farmbench/engine/ledger.ts:140-199 | source-verified | advanceAdviceNight and balanced ledger posting |
| Grounded truth | src/farmbench/tools/registry/info-advice.ts#weatherAdviceGround :101-151 | source-verified | engine weather truth and workWindowGate result returned as topic data |
| Decision consumer | src/farmbench/tools/registry/markets-tool-sell-spot.ts:129-155,568-575 | source-verified | no work-order or scheduler consumer references the paid observation |

## Complete end-to-end trace

- Registration: single `get_advice` entry `src/farmbench/tools/registry/info-advice.ts:201-631` merged into `TOOL_REGISTRY` at `src/farmbench/tools/registry.ts:49,135`; phase `*`, domain `observe`, `readOnly:false`.
- Schema: `inputSchema` admits `action`, `adviceReadId`, `read_id`, `signalRef`, `source`, `sourceId`, `source_id`, `topic`, crop/field/lot/machine/order/worker/work_order ids and year/day ranges (`src/farmbench/tools/registry/info-advice.ts:213-237`).
- Availability: `availableToolsForState` imposes no source-specific predicate; the handler's cash, owner-hour and topic guards are the only gates.
- Observation produced by `adviceObservation` (`src/farmbench/engine/info-network.ts:315-354`) with seeded noise (`src/farmbench/tools/registry/info-advice.ts:465-487`).
- Immediate read is explicitly `decisionUsable:false`; only a delivered price signal can move a sale (`src/farmbench/tools/registry/info-advice.ts:598-607`).
- Observation: retained reads and pending requests published by `src/farmbench/engine/observe.ts:2391-2401`; delivered signal by `src/farmbench/engine/observe-views.ts:1242`; alert paths in `observe-alerts.ts:1744`.
- Invariants: `assertAdviceState` (`src/farmbench/engine/state/invariants-extra.ts:1191-1254`) caps duplicate keys/pending requests at 24; `assertStateInvariants` (`state/invariants.ts`) is called by `runTick` (`src/farmbench/engine/tick.ts:102-104`).

## Findings at this stage

### ADV-01 — High: Paid forecast never gates a work window or work order

Evidence: `weatherAdviceGround` derives storm/heat/frost truth from `workWindowGate(state,'outdoor')` and `dailyWeather` (`src/farmbench/tools/registry/info-advice.ts:101-151`), but the work-order path calls the same engine gate directly (`src/farmbench/tools/registry/info-advice.ts:108-117`). No tool consumes the returned `storm`, `frostGate`, `heatIndex` or forecast to authorize or block work.

Fix: Add a `signalRef` argument to work-order activation and consume a fresh weather signal via an `adviceSaleDecision`-style lookup; at minimum publish `advisoryOnly: true`.

Regression (+): A fresh storm signal blocks `plant` and the rejection names the signal and enabling tool.

Regression (-): A subscriber that buys the storm read still receives the same work-order permission as an unsubscribed agent.


Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat requires a 730-day horizon to reach its year_offset=1 harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not treated as proof of entity viability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime behavior is NOT re-probed.
