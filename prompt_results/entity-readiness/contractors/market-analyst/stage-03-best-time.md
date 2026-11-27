# Stage 3: Best time to engage — market analyst

**Stage verdict: Partially functional.** Fee, accuracy, lag and the 3-day freshness figure are disclosed before purchase; a sale must fall inside the usable window.

Evidence classes: source-verified = direct read of current src/ symbol; committed-artifact = dated repository artifact; historical = prior audit; runtime-probed = only if a fixed-seed dispatcher probe was actually run (none were run here). All claims below are source-verified unless marked otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Public tool/action + schema | src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries :201-631 / src/farmbench/tools/registry.ts#exportToolSchemas | source-verified | Schema: `inputSchema` admits `action`, `adviceReadId`, `read_id`, `signalRef`, `source`, `sourceId`, `source_id`, `topic`, crop/field/lot/machine/order/worker/work_order ids and year/day ranges (`src/farmbench/tools/registry/info-advice.ts:213-237`). |
| Registration + availability | src/farmbench/tools/registry/info-advice.ts:201-211; src/farmbench/tools/registry.ts:49,135 | source-verified | one entry, phase *, provider-visible; no hidden predicate |
| Handler / mutation | src/farmbench/tools/registry/info-advice.ts:240-629 | source-verified | see trace |
| Night / settle | src/farmbench/engine/finance-system.ts:146; src/farmbench/engine/tick.ts:80-106; src/farmbench/engine/ledger.ts:140-199 | source-verified | advanceAdviceNight and balanced ledger posting |
| Freshness disclosure | src/farmbench/tools/registry/info-advice.ts:343-344,498,610; src/farmbench/engine/market-advice.ts:60,299-300 | source-verified | ADVICE_FRESHNESS_DAYS=3 on the read; signal expires 3 days after dueAt |
| Pre-purchase disclosure | src/farmbench/tools/registry/info-advice.ts:313-329 | source-verified | no-source call returns cost, lag, accuracy, bias and subscription coverage before any charge |

## Complete end-to-end trace

- Registration: single `get_advice` entry `src/farmbench/tools/registry/info-advice.ts:201-631` merged into `TOOL_REGISTRY` at `src/farmbench/tools/registry.ts:49,135`; phase `*`, domain `observe`, `readOnly:false`.
- Schema: `inputSchema` admits `action`, `adviceReadId`, `read_id`, `signalRef`, `source`, `sourceId`, `source_id`, `topic`, crop/field/lot/machine/order/worker/work_order ids and year/day ranges (`src/farmbench/tools/registry/info-advice.ts:213-237`).
- Availability: `availableToolsForState` imposes no source-specific predicate; the handler's cash, owner-hour and topic guards are the only gates.
- Read expiry checked by `staleRead` (`src/farmbench/tools/registry/info-advice.ts:181-198,256-267`).
- Signal expiry checked by `adviceSignalFresh` (`src/farmbench/engine/market-advice.ts:194-206,419-421`).
- Observation: retained reads and pending requests published by `src/farmbench/engine/observe.ts:2391-2401`; delivered signal by `src/farmbench/engine/observe-views.ts:1242`; alert paths in `observe-alerts.ts:1744`.
- Invariants: `assertAdviceState` (`src/farmbench/engine/state/invariants-extra.ts:1191-1254`) caps duplicate keys/pending requests at 24; `assertStateInvariants` (`state/invariants.ts`) is called by `runTick` (`src/farmbench/engine/tick.ts:102-104`).

## Findings at this stage

### ADV-03 — Medium: Signal usable window is shorter than the advertised freshness window

Evidence: `ADVICE_FRESHNESS_DAYS = 3` (`src/farmbench/tools/registry/info-advice.ts:68`) applies to the retained read, while a delivered signal expires 3 days after `dueAt` (`src/farmbench/engine/market-advice.ts:299-300,60`). With lag 1 the signal is usable only days D+1..D+4; a sale outside that window gets no benefit.

Fix: Publish both clocks distinctly in tool data and observation; alert when a scheduled sale lies outside `expiresAt`.

Regression (+): A sale on D+2 inside both windows accepts the signal.

Regression (-): A sale on D+5 with the same signal is rejected `STALE_ADVICE` (`src/farmbench/engine/market-advice.ts:419-421`).


Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat requires a 730-day horizon to reach its year_offset=1 harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not treated as proof of entity viability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime behavior is NOT re-probed.
