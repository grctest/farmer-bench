# Stage 4: Lag and decision value — extension bulletin

**Stage verdict: Partially functional.** A read on day D is usable only after the published lag; a stale read is rejected, not relabelled fresh.

Evidence classes: source-verified = direct read of current src/ symbol; committed-artifact = dated repository artifact; historical = prior audit; runtime-probed = only if a fixed-seed dispatcher probe was actually run (none were run here). All claims below are source-verified unless marked otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Public tool/action + schema | src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries :201-631 / src/farmbench/tools/registry.ts#exportToolSchemas | source-verified | Schema: `inputSchema` admits `action`, `adviceReadId`, `read_id`, `signalRef`, `source`, `sourceId`, `source_id`, `topic`, crop/field/lot/machine/order/worker/work_order ids and year/day ranges (`src/farmbench/tools/registry/info-advice.ts:213-237`). |
| Registration + availability | src/farmbench/tools/registry/info-advice.ts:201-211; src/farmbench/tools/registry.ts:49,135 | source-verified | one entry, phase *, provider-visible; no hidden predicate |
| Handler / mutation | src/farmbench/tools/registry/info-advice.ts:240-629 | source-verified | see trace |
| Night / settle | src/farmbench/engine/finance-system.ts:146; src/farmbench/engine/tick.ts:80-106; src/farmbench/engine/ledger.ts:140-199 | source-verified | advanceAdviceNight and balanced ledger posting |
| No backdating | src/farmbench/tools/registry/info-advice.ts:493-498 | source-verified | `observedAt` is current day; `provisionalLabelDay` is a label only |
| Stale rejection | src/farmbench/tools/registry/info-advice.ts:256-267; src/farmbench/engine/market-advice.ts:419-421 | source-verified | `STALE_ADVICE` with `expiresAt` and `enablingTool`, state unchanged |

## Complete end-to-end trace

- Registration: single `get_advice` entry `src/farmbench/tools/registry/info-advice.ts:201-631` merged into `TOOL_REGISTRY` at `src/farmbench/tools/registry.ts:49,135`; phase `*`, domain `observe`, `readOnly:false`.
- Schema: `inputSchema` admits `action`, `adviceReadId`, `read_id`, `signalRef`, `source`, `sourceId`, `source_id`, `topic`, crop/field/lot/machine/order/worker/work_order ids and year/day ranges (`src/farmbench/tools/registry/info-advice.ts:213-237`).
- Availability: `availableToolsForState` imposes no source-specific predicate; the handler's cash, owner-hour and topic guards are the only gates.
- `makePendingAdviceRequest` computes `dueAt = current + lagDays` (`src/farmbench/engine/market-advice.ts:287-315`).
- `adviceSalePriceMultiplier` is capped and never mints a price (`src/farmbench/engine/market-advice.ts:438-455`).
- Observation: retained reads and pending requests published by `src/farmbench/engine/observe.ts:2391-2401`; delivered signal by `src/farmbench/engine/observe-views.ts:1242`; alert paths in `observe-alerts.ts:1744`.
- Invariants: `assertAdviceState` (`src/farmbench/engine/state/invariants-extra.ts:1191-1254`) caps duplicate keys/pending requests at 24; `assertStateInvariants` (`state/invariants.ts`) is called by `runTick` (`src/farmbench/engine/tick.ts:102-104`).

## Findings at this stage

### ADV-02 — Medium: Zero cash fee is real but owner-hours and lag are charged from state

Evidence: `costCents: 0` (`src/farmbench/engine/info-network.ts:65-73`) passes the cash gate (`src/farmbench/tools/registry/info-advice.ts:377-386`) while `chargeAdviceHours` debits 0.25 hours (`src/farmbench/engine/market-advice.ts:153-177`; `src/farmbench/tools/registry/info-advice.ts:544-555`) and `advisedLagDays` returns 3 (`src/farmbench/engine/info-subscriptions.ts:183-197`).

Fix: Keep the owner-hour charge and expose it in observation; document that 'free' means cash-free only.

Regression (+): A free read on day D charges 0¢, 0.25 owner-hours, and delivers on D+3.

Regression (-): A read on a day with 16 already-worked hours is rejected `NO_OPERATOR` (`src/farmbench/tools/registry/info-advice.ts:387-398`).


Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat requires a 730-day horizon to reach its year_offset=1 harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not treated as proof of entity viability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime behavior is NOT re-probed.
