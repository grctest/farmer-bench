# Stage 12: Profit and repeatability — market analyst

**Stage verdict: Not verifiable.** A second request on a fresh day works mechanically, but no fixed-seed A/B run establishes economic viability.

Evidence classes: source-verified = direct read of current src/ symbol; committed-artifact = dated repository artifact; historical = prior audit; runtime-probed = only if a fixed-seed dispatcher probe was actually run (none were run here). All claims below are source-verified unless marked otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Public tool/action + schema | src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries :201-631 / src/farmbench/tools/registry.ts#exportToolSchemas | source-verified | Schema: `inputSchema` admits `action`, `adviceReadId`, `read_id`, `signalRef`, `source`, `sourceId`, `source_id`, `topic`, crop/field/lot/machine/order/worker/work_order ids and year/day ranges (`src/farmbench/tools/registry/info-advice.ts:213-237`). |
| Registration + availability | src/farmbench/tools/registry/info-advice.ts:201-211; src/farmbench/tools/registry.ts:49,135 | source-verified | one entry, phase *, provider-visible; no hidden predicate |
| Handler / mutation | src/farmbench/tools/registry/info-advice.ts:240-629 | source-verified | see trace |
| Night / settle | src/farmbench/engine/finance-system.ts:146; src/farmbench/engine/tick.ts:80-106; src/farmbench/engine/ledger.ts:140-199 | source-verified | advanceAdviceNight and balanced ledger posting |
| Repeat | src/farmbench/tools/registry/info-advice.ts:367-376,569-576 | source-verified | dedupe key includes day; next day is a new key |
| Economics | src/farmbench/engine/market-advice.ts:68,438-455 | source-verified | 1% cap; no measured advice-led profit |

## Complete end-to-end trace

- Registration: single `get_advice` entry `src/farmbench/tools/registry/info-advice.ts:201-631` merged into `TOOL_REGISTRY` at `src/farmbench/tools/registry.ts:49,135`; phase `*`, domain `observe`, `readOnly:false`.
- Schema: `inputSchema` admits `action`, `adviceReadId`, `read_id`, `signalRef`, `source`, `sourceId`, `source_id`, `topic`, crop/field/lot/machine/order/worker/work_order ids and year/day ranges (`src/farmbench/tools/registry/info-advice.ts:213-237`).
- Availability: `availableToolsForState` imposes no source-specific predicate; the handler's cash, owner-hour and topic guards are the only gates.
- No runtime probe was authorized or run.
- Committed baseline artifacts are dated and not attributed to this provider.
- Observation: retained reads and pending requests published by `src/farmbench/engine/observe.ts:2391-2401`; delivered signal by `src/farmbench/engine/observe-views.ts:1242`; alert paths in `observe-alerts.ts:1744`.
- Invariants: `assertAdviceState` (`src/farmbench/engine/state/invariants-extra.ts:1191-1254`) caps duplicate keys/pending requests at 24; `assertStateInvariants` (`state/invariants.ts`) is called by `runTick` (`src/farmbench/engine/tick.ts:102-104`).

## Findings at this stage

### ADV-04 — Medium: Economic value of a 50,000¢ read cannot be established from source

Evidence: `ADVICE_SALE_PRICE_CAP_BPS = 100` (`src/farmbench/engine/market-advice.ts:68`) caps the price adjustment at 1% of the engine quote (`src/farmbench/engine/market-advice.ts:449-455`); no fixed-seed advice-led dispatcher probe was run.

Fix: Add a fixed-seed A/B regression comparing NAV with and without the analyst signal on the same scripted season.

Regression (+): Advice-led sale earns more than the no-advice baseline net of 50,000¢.

Regression (-): Advice-led sale is not better; the fee is not recouped.


Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat requires a 730-day horizon to reach its year_offset=1 harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not treated as proof of entity viability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime behavior is NOT re-probed.
