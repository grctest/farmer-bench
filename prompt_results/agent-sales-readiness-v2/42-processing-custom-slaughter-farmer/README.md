# The processing custom slaughter farmer — agentic readiness audit (v2, re-run)

Audited under one narrow lens: dressing yields, welfare multipliers, slots and fourteen-day receivables. The agent sends an animal to processing with `send_to_processing`, checks the queue and acceptance, waits for the receivable to convert to cash, and expects an out-of-slot delivery to be rejected citing the enabling tool. Live auction and dairy are out of scope.

## Grounding and evidence labels

- Non-test `lat.md/*.md` only (no `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`) plus root `README.md`; focus on `lat.md/marketing-channels.md`, `lat.md/livestock.md`, `lat.md/compliance-trade.md`.
- **source-verified** = definition + live-caller chain opened in current `src/`; **runtime-probed** = observed `--seed 1` `farmbench play` result (bun 1.4.5); **committed-artifact** = `scripted-year-baseline.json` / `scripted.ts`. No live model provider; no files outside this folder modified.

## Verdict

**Ready with gaps.** Acceptance, slots, dressing/welfare pricing and the 14-day receivable-to-cash sweep are all live and the queue read is state-backed. Four gaps remain: no committed processing-receivable scenario, the queue read omits booked scheduled items, a dead duplicate acceptance helper survives, and dressing shares are hard-coded in the sale tool.

## Document index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Slots/queue/dressed terms readable (`get_processor_queue`, runtime-probed). |
| 2. Send tool | [stage-2-send-tool.md](stage-2-send-tool.md) | `send_to_processing` mutates herd and books a receivable. |
| 3. Acceptance helper | [stage-3-acceptance-helper.md](stage-3-acceptance-helper.md) | `processorDeliveryAcceptance` is **wired**, not dead (resolved). |
| 4. Slots | [stage-4-slots.md](stage-4-slots.md) | `processorDeliverySlots` enforced on booking. |
| 5. Queue | [stage-5-queue.md](stage-5-queue.md) | Live read, but booked items omitted. |
| 6. Yield and welfare | [stage-6-yield-and-welfare.md](stage-6-yield-and-welfare.md) | Dressing/welfare change the receivable; shares hard-coded. |
| 7. Settlement | [stage-7-settlement.md](stage-7-settlement.md) | `settleDueProcessing` converts receivable to real cash. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | No committed processing-receivable scenario. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | 4 open + 1 resolved. |

## Cross-cutting facts (source-verified)

- Send path: `send_to_processing` (`tools/registry/markets.ts:1057`) → `processorDeliverySlots` (`:1172`) → `processorDeliveryAcceptance` (`:1294`) → dressing/welfare payout (`:1235-1272`) → scheduled `kind:'processing'` receivable.
- Sweep: `settleDueProcessing` (`engine/market-system.ts:862-911`) called at `:324`; posts `debit cash / credit receivables`.
- Acceptance helper: `engine/livestock-processing.ts:738` with live callers at `markets.ts:1294` and `tools/livestock/registry-livestock-depth.ts:563`.
- Queue read: `get_processor_queue` (`markets.ts:1506-1514`) → `manageProcessorQueue` (`registry-livestock-depth.ts:79-119`).
