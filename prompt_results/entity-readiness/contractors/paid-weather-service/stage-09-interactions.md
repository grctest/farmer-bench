# Stage 9: Interaction with fields, herds, machines and staff — paid weather service

**Stage verdict: Fully functional.** Advice touches observation, cash/ledger and owner-hours only; no hidden field/herd/machine mutation was found.

Evidence classes: source-verified = direct read of current src/ symbol; committed-artifact = dated repository artifact; historical = prior audit; runtime-probed = only if a fixed-seed dispatcher probe was actually run (none were run here). All claims below are source-verified unless marked otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Public tool/action + schema | src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries :201-631 / src/farmbench/tools/registry.ts#exportToolSchemas | source-verified | Schema: `inputSchema` admits `action`, `adviceReadId`, `read_id`, `signalRef`, `source`, `sourceId`, `source_id`, `topic`, crop/field/lot/machine/order/worker/work_order ids and year/day ranges (`src/farmbench/tools/registry/info-advice.ts:213-237`). |
| Registration + availability | src/farmbench/tools/registry/info-advice.ts:201-211; src/farmbench/tools/registry.ts:49,135 | source-verified | one entry, phase *, provider-visible; no hidden predicate |
| Handler / mutation | src/farmbench/tools/registry/info-advice.ts:240-629 | source-verified | see trace |
| Night / settle | src/farmbench/engine/finance-system.ts:146; src/farmbench/engine/tick.ts:80-106; src/farmbench/engine/ledger.ts:140-199 | source-verified | advanceAdviceNight and balanced ledger posting |
| Mutation scope | src/farmbench/tools/registry/info-advice.ts:556-582 | source-verified | only extendedSystems.infoNetwork, ledger and finance.cashCents change |
| Reputation | src/farmbench/engine/market-advice.ts:272-282 | source-verified | buyer_reputation reads an existing band; no standing mutation |

## Complete end-to-end trace

- Registration: single `get_advice` entry `src/farmbench/tools/registry/info-advice.ts:201-631` merged into `TOOL_REGISTRY` at `src/farmbench/tools/registry.ts:49,135`; phase `*`, domain `observe`, `readOnly:false`.
- Schema: `inputSchema` admits `action`, `adviceReadId`, `read_id`, `signalRef`, `source`, `sourceId`, `source_id`, `topic`, crop/field/lot/machine/order/worker/work_order ids and year/day ranges (`src/farmbench/tools/registry/info-advice.ts:213-237`).
- Availability: `availableToolsForState` imposes no source-specific predicate; the handler's cash, owner-hour and topic guards are the only gates.
- `workWindowGate` is read-only (`src/farmbench/tools/registry/info-advice.ts:108`).
- `chargeAdviceHours` touches wellbeing hours and the info seam only (`src/farmbench/engine/market-advice.ts:153-177`).
- Observation: retained reads and pending requests published by `src/farmbench/engine/observe.ts:2391-2401`; delivered signal by `src/farmbench/engine/observe-views.ts:1242`; alert paths in `observe-alerts.ts:1744`.
- Invariants: `assertAdviceState` (`src/farmbench/engine/state/invariants-extra.ts:1191-1254`) caps duplicate keys/pending requests at 24; `assertStateInvariants` (`state/invariants.ts`) is called by `runTick` (`src/farmbench/engine/tick.ts:102-104`).

## Findings at this stage

### ADV-01 — High: Paid forecast never gates a work window or work order

Evidence: `weatherAdviceGround` derives storm/heat/frost truth from `workWindowGate(state,'outdoor')` and `dailyWeather` (`src/farmbench/tools/registry/info-advice.ts:101-151`), but the work-order path calls the same engine gate directly (`src/farmbench/tools/registry/info-advice.ts:108-117`). No tool consumes the returned `storm`, `frostGate`, `heatIndex` or forecast to authorize or block work.

Fix: Add a `signalRef` argument to work-order activation and consume a fresh weather signal via an `adviceSaleDecision`-style lookup; at minimum publish `advisoryOnly: true`.

Regression (+): A fresh storm signal blocks `plant` and the rejection names the signal and enabling tool.

Regression (-): A subscriber that buys the storm read still receives the same work-order permission as an unsubscribed agent.


Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat requires a 730-day horizon to reach its year_offset=1 harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not treated as proof of entity viability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime behavior is NOT re-probed.
