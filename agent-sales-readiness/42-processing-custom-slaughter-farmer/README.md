# The processing custom slaughter farmer — agentic readiness audit

This folder audits whether an agent playing one narrow sales strategy — send a fed/layer animal to a processor, take the dressed-value receivable, wait fourteen days for cash — can run that loop end to end through FarmBench's public tool surface over a 365-day season. The persona does not auction live animals, run a dairy, or touch crops except to fund the herd. The lens is deliberately suspicious: a helper with no live caller, a notice-only result, or a price/premium/grade that never reaches cash, receivables, NAV or buyer standing is a finding, not a pass.

## Scope and method

- Grounded in `README.md` and the non-test `lat.md` docs, especially [[lat.md/marketing-channels]], [[lat.md/livestock]], [[lat.md/livestock-systems]], [[lat.md/compliance-trade]], [[lat.md/tool-plumbing]], [[lat.md/events-markets#Markets and prices]], [[lat.md/validity]], [[lat.md/validity-evidence#Baselines]], [[lat.md/catalog-domains]], [[lat.md/tool-catalog]], [[lat.md/tool-domains]], [[lat.md/tool-domains#Schema fallbacks]], [[lat.md/agent-readiness]], [[lat.md/simulation#Phase clock]].
- Every section-4 symbol plus every helper the docs name was opened in source; callers were traced across `src/` and `tests/` via Grep, together with dispatcher routes, tool registration, night settlement, ledger posting, NAV and buyer-standing paths. No source, test or `lat.md/` file was modified and no live model provider was invoked.
- Runtime: a fixed-seed (`--seed 1`) smoke, the committed `scripted_farm_year` driver, and direct `createRun`→`createSession`→`invokeTool` tool probes **did run** in this environment (no EIO was observed on this attempt). Real observed results are recorded in [findings-and-fixes.md](findings-and-fixes.md) F-08; the brief's predicted `EIO reading .../rng.ts` is treated as a documented flakiness caveat, not a fabricated blocker. The driver never calls `send_to_processing`, so processing settlement is evidenced by the direct tool probe plus source, not by the committed baseline.

## Verdict

**Partly agent-ready.** The suspected dead seam is mostly a false alarm: `processorDeliveryAcceptance` has a live production caller (`registry-livestock-depth.ts:452`), and `send_to_processing` (`markets.ts:1361`) is a real mutating tool — a seed-1 probe posted a 776-cent, day-15 processing receivable with a 1.034 welfare multiplier and a real `receivables` ledger debit, and night settlement consumed it into cash on day 16. But the persona's chosen tool **bypasses** the acceptance helper and its welfare floor/weight bands, slot usage is keyed to the booking day instead of the pickup day, the slot rejection carries no `enablingTool`, and the schema advertises a `reschedule_processing_pickup` tool that does not exist. The persona can reach and settle dressed value, but not through the acceptance/slot/rescheduling contract the brief and docs describe.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Queue read and `send_to_processing` opportunity are live; dressed-value/pickup risk never surfaces in observation. |
| 2. Send tool | [stage-2-send-tool.md](stage-2-send-tool.md) | Exposed, herd-gated and mutating: head removed, receivable posted, slot usage written. |
| 3. Acceptance helper | [stage-3-acceptance-helper.md](stage-3-acceptance-helper.md) | Live on `manage_livestock processor_delivery` but bypassed by the persona's `send_to_processing`. |
| 4. Slots | [stage-4-slots.md](stage-4-slots.md) | 500-head cap enforced, but usage is keyed to booking day and rejection cites no enabling tool. |
| 5. Queue | [stage-5-queue.md](stage-5-queue.md) | `get_processor_queue` is live and state-backed, but projects herd head, not booked receivables. |
| 6. Yield and welfare | [stage-6-yield-and-welfare.md](stage-6-yield-and-welfare.md) | 62/74/72% dressing and welfare multiplier reach the receivable; acceptance `priceMultiplier` does not. |
| 7. Settlement | [stage-7-settlement.md](stage-7-settlement.md) | `settleDueProcessing` runs nightly and converts the receivable to real cash; no reschedule tool exists. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Seed-1 probes confirm send/settle; committed baseline omits processing; no buyer-standing effect. |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-10 with exact file/symbol fixes and fix order. |

## Cross-cutting facts

- Phase clock is 4 phases × 365 days = 1460 ticks (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`); the seed-1 driver probe completed exactly 1460 ticks. [[lat.md/simulation#Phase clock]]
- `send_to_processing` is registered at `src/farmbench/tools/registry/markets.ts:1361`, spread into the registry at `src/farmbench/tools/registry.ts:143`, and gated to runs with a livestock domain by `LIVESTOCK_ONLY_TOOLS` (`registry.ts:461-471`, `availableToolsForState` at `:474-492`).
- The nightly sale settlement is `src/farmbench/engine/market-system.ts#settleDueProcessing:641` (private), invoked only when `clock.phase === 'night'` at `market-system.ts:184-185` from `createMarketSystem`, which is a standard tick system (`src/farmbench/engine/systems.ts:181`, `src/farmbench/engine/tick.ts:29`). [[lat.md/simulation#Tick ordering]]
- Dressed value is inline, not a helper: feedlot 62%, swine 74%, broiler 72% of catalog `base_price` per live-weight pound (`markets.ts:1481-1516`); layer is a flat `spent-hens` per-head rate. [[lat.md/livestock-systems#Movement, processing, and reportables]]
- Welfare reaches cash via `welfarePremiumMultiplier` (`src/farmbench/engine/livestock-welfare.ts:63-79`) × transport multiplier at `markets.ts:1540-1545`; the separate `processorDeliveryAcceptance.priceMultiplier` (`livestock-processing.ts:372-373`) is used only by the depth path. [[lat.md/livestock-systems#Welfare and husbandry]]
- Slots use `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD = 500` (`livestock-processing.ts:25`) and `processorDeliverySlots` (`:242-311`); daily usage is stored on `extendedSystems.processorDeliveryUsage` keyed `${yearIndex}-${day}` (`markets.ts:1447-1462`, written at `:1598-1604`).
- Caller prices are rejected: `PRODUCT_PRICE_ARGS` (`registry-livestock-sales.ts:103-113`, enforced `:159-171`) and `send_to_processing` accepts no price argument, so payout is always engine/catalog-derived. [[lat.md/tool-domains#Schema fallbacks]]
- `get_processor_queue` delegates to `manageProcessorQueue` (`markets.ts:1669`, `registry-livestock-depth.ts:61-96`), which re-derives slots from live `state.livestock` head counts minus current-day usage; it never reads `state.scheduled` receivables.
- `processorPickupRisk` is declared on `HerdObservation` (`src/farmbench/engine/observe.ts:307`) but never populated by `buildObservation`; scheduled processing items surface as deadlines only within 3 days (`NEAR_TERM_DEADLINE_DAYS = 3`, `observe.ts:48,1718-1721`) and `scheduledDeadline` attaches no `enablingTool` (`:2399-2413`). [[lat.md/tools#Observations]]
- Doc drift: [[lat.md/marketing-channels]] does not document custom slaughter/slots/receivables (they live in [[lat.md/livestock-systems#Movement, processing, and reportables]] and [[lat.md/tool-plumbing#Tool plumbing#Livestock sales and processing]]), and [[lat.md/validity-evidence#Baselines]] says seeds are unprofitable while `docs/reference/scripted-year-baseline.json` shows all three profitable (seed 1 profitCents 427967).
