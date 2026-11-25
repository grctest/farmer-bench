# Processing custom slaughter farmer — agentic readiness audit (v2)

This folder audits one narrow lens: an agent sends an animal to processing with `send_to_processing`, checks acceptance and the processor queue, and waits for the fourteen-day receivable to convert to cash. The persona does not auction live animals or run a dairy; the question is whether dressed value, welfare acceptance and processing receivables are exposed, reachable and settled.

## Scope and method

- Grounded in `README.md` and non-test docs, especially [[lat.md/marketing-channels]], [[lat.md/livestock]], [[lat.md/livestock-systems#Movement, processing, and reportables]], [[lat.md/compliance-trade#Food safety]], [[lat.md/tool-catalog]], [[lat.md/tool-domains]], [[lat.md/agent-readiness]], [[lat.md/simulation]], [[lat.md/validity]] and [[lat.md/validity-evidence]].
- Traced every section-4 symbol in source and all callers across `src/` and `tests/`: `send_to_processing`, `settleDueProcessing`, `processorDeliveryAcceptance`, `processorDeliverySlots`, `get_processor_queue`, plus schema fallbacks, night wiring and observation surfaces.
- One fixed-seed (`--seed 1`) CLI probe was attempted three times and blocked by injected `EIO reading .../src/farmbench/cli/commands/verify-run.ts`. No live model provider was invoked; findings rest on source-verified caller chains and `docs/reference/scripted-year-baseline.json`, with probe unreproducibility recorded as an Info finding.

## Verdict

**Partially ready.** The formerly dead acceptance helper is now wired into `send_to_processing` with state-derived weight bands, the receivable settles to cash on the Night path, and caller prices are rejected. The blocking gaps are that slot usage is keyed to the booking day rather than the pickup day, a phantom `reschedule_processing_pickup` is still advertised by the schema, and no committed 365-day artifact exercises a processing sale.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Opportunity advertises processing, but dressed value/welfare/pickup timing are absent from observation. |
| 2. Send tool | [stage-2-send-tool.md](stage-2-send-tool.md) | `send_to_processing` is registered, mutates herd and books a receivable. |
| 3. Acceptance helper | [stage-3-acceptance-helper.md](stage-3-acceptance-helper.md) | `processorDeliveryAcceptance` is now live with catalog-derived weight bands. |
| 4. Slots | [stage-4-slots.md](stage-4-slots.md) | 500-head cap enforced, but usage is keyed to booking day not pickup day. |
| 5. Queue | [stage-5-queue.md](stage-5-queue.md) | `get_processor_queue` is state-backed yet absent from the fallback schema; a phantom reschedule tool is advertised. |
| 6. Yield and welfare | [stage-6-yield-and-welfare.md](stage-6-yield-and-welfare.md) | Dressing yields and welfare multiplier reach the receivable. |
| 7. Settlement | [stage-7-settlement.md](stage-7-settlement.md) | `settleDueProcessing` converts the fourteen-day receivable to cash on the Night path. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Cash mechanics are real; no season artifact or buyer-standing effect for processing. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-09 with gaps resolved since v1. |

## Cross-cutting facts

- `send_to_processing` is registered at `src/farmbench/tools/registry/markets.ts:891-1207` (assembled via `registry.ts:147`). It calls the unified `livestockSaleGate` (`:947-979`), `processorDeliverySlots` (`:984-996`) and `processorDeliveryAcceptance` (`:1084-1096`).
- `processorDeliveryAcceptance` is defined at `src/farmbench/engine/livestock-processing.ts:535-570` with `DELIVERY_WELFARE_FLOOR = WELFARE_MINIMUM_STANDARD` (`:124`); its single production caller is `markets.ts:1084`. [[lat.md/livestock-systems#Welfare and husbandry]]
- `processorDeliverySlots` (`livestock-processing.ts:438-480`) caps per-slot head against `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD = 500` (`:34`). `send_to_processing` stores usage under `${yearIndex}-${day}` (`markets.ts:980,1171-1174`), i.e. the booking day, while the receivable's `dueDay` is `slot.slotDay` (`:1134-1145`).
- Night settlement: `settleDueProcessing` is defined at `src/farmbench/engine/market-system.ts:713-733` and invoked at `:249` inside the `clock.phase === 'night'` branch; it posts `cash`/`receivables` at `:736-773`.
- `get_processor_queue` is registered at `src/farmbench/tools/registry/markets.ts:1261-1272` and delegates to `manageProcessorQueue` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:72`). The fallback schema `src/farmbench/tools/input-schema-fallbacks.json` has no `get_processor_queue` entry but still lists `reschedule_processing_pickup`, which has no handler anywhere in `src/`. [[lat.md/tool-domains#Schema fallbacks]]
- Caller prices are not used: dressing payouts come from catalog `products` via `priceFor` (`markets.ts:1013-1049`).
- Reference baseline `docs/reference/scripted-year-baseline.json:1-45` plus 12 mechanics (`:48-330`) contain no processing scenario. [[lat.md/validity-evidence#Baselines]]
- Clock: 4 phases × 365 days (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`). [[lat.md/simulation#Phase clock]]
