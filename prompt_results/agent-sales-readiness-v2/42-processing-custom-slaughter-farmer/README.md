# Prompt: The processing custom slaughter farmer

Runtime + source audit of `prompts/sales-prompts/42-processing-custom-slaughter-farmer.md`, executed on 2026-12-29 against the current tree with fixed seed `--seed 1`.

## Implementation status (2026-12-31)

**Implemented and verified — every finding F-01 through F-10 is enforced and covered by `tests/unit/engine/agent-sales-readiness-v2-processing-custom-slaughter.test.ts` (13 pass / 0 fail, verified by the orchestrator).** Pickup-day slot capacity binds, refusals carry enabling tools and next-slot/weight bounds, observation exposes a processing quote/slice, the queue projects booked deliveries, standstill is cohort-scoped, and capacity reads the slot ledger with legacy fallback. The original 2026-12-29 audit verdict is preserved below.

## Original audit verdict (2026-12-29)

**Works end-to-end, with a pickup-day slot-bookkeeping gap and missing enabling-tool hints on refusals.** The custom-slaughter loop is real, not cosmetic: `send_to_processing` removes head, derives the carcass value from live weight through the published dressing share and the herd's state-derived grade/welfare, books a `processing` receivable, and `settleDueProcessing` converts that receivable to cash on the pickup night. The fourteen-day lag, the slot refusal and the welfare/dressing multipliers all change real cash, receivable or standing values in dispatcher probes.

- **Works:** `send_to_processing` (`src/farmbench/tools/registry/markets.ts:1880`) is exposed and mutates herd head, `scheduled` processing items, the ledger (`receivables` debit / `livestock` credit / `losses` write-off), processor standing (50→52, delta +2) and both slot counters; `processorDeliveryAcceptance` (`src/farmbench/engine/livestock-processing.ts:1006`) has two live callers (`markets.ts:2233`, `registry-livestock-depth.ts:677`) — it is **not** unwired; `processorDeliverySlots` (`livestock-processing.ts:847`) runs at booking (`markets.ts:2067`) and over-capacity is refused `NO_DELIVERY_SLOT`; `get_processor_queue` (`markets.ts:2593` → `registry-livestock-depth.ts:99`) reads live state; `settleDueProcessing` (`engine/market-system.ts:1150`, invoked from the night pass at `market-system.ts:571`) posts `PROCESSOR-PAYMENT:PROC-0-1-1` advice cash `9027` c on day 15 night (probe); dressing yield (62% feedlot) and welfare (83→79 score) move the receivable by 4,463 c; caller-supplied prices/grades are rejected (`VALIDATION_ERROR`, `ignoredArgs`) and the engine quote is used.
- **Broken / misleading:** the slot ledger is keyed on the **request** day, not the pickup day (`markets.ts:2227-2231, 2445-2450`; `livestock-processing.ts:225-235`), so two bookings for the same pickup day are accepted on different request days (probe: `prairie_processing:0-1` = 40 head and `prairie_processing:0-2` = 19 head, both due day 15); `send_to_processing` gate refusals drop the `gate.enablingTool` that the shared gate computes, so `STANDSTILL_BLOCK`/`CLINICAL_SICK` return with no remediation tool; `NO_DELIVERY_SLOT` and `DELIVERY_REJECTED` also omit an enabling tool (probe shows neither key); observation exposes no `send_to_processing` slot, queue-depth or dressed-value terms — only `get_processor_queue` and the post-sale response reveal them; and there is no pre-sale processing quote.
- **Blocker:** the fixed-seed 365-day dispatcher season reached day 300 and then stalled: the dispatcher freezes the clock when `isBankrupt` fires (`scoring.ts#bankruptcyReason`), and a send-only farm that does not manage crops/feed goes insolvent before day 365. The run is reported as **partial** in [08-settlement-and-evidence.md](08-settlement-and-evidence.md); the 15-day settlement window itself was completed end-to-end.

## Evidence classes

- `source-verified` — file/symbol existence and live-caller chain traced in the current tree.
- `runtime-probed` — fixed-seed `--seed 1` dispatcher probes recorded in [verification.md](verification.md), with scripts and transcripts in `probes-current/`.

The pre-existing `probes/` directory (if present) was left untouched. All executed probes live in `probes-current/`.

## Evidence summary

| Check | Result |
|---|---|
| `processorDeliveryAcceptance` live callers | 2 (`markets.ts:2233`, `registry-livestock-depth.ts:677`) — not dead code |
| `processorDeliverySlots` live callers | 3 (`markets.ts:2067`, `registry-livestock-depth.ts:115, 712`) |
| `settleDueProcessing` live caller | Night pass, `market-system.ts:571` |
| `send_to_processing` exposed | yes (`registry.ts:1088`, event handler `markets.ts:1880`) |
| `get_processor_queue` exposed | yes (`markets.ts:2593`) |
| Dressing yield applied | yes — 600 kg feedlot × 0.62 → `basePayoutCents` 495,936 (probe) |
| Welfare multiplier changes receivable | yes — welfare 83 → 1.041 vs 79 → 1.032; payout 500,895 vs 496,432 (probe) |
| 14-day settlement to cash | yes — `POST-000028`, day 15 night, 9,027 c cash (probe) |
| Slot enforcement on same-day boundary | yes — `NO_DELIVERY_SLOT`, `deferredHead: 20` |
| Slot enforcement on pickup day | **no** — ledger keyed by request day (probe) |
| Caller price rejected | yes — `VALIDATION_ERROR`, `ignoredArgs: [grade, priceCents]` |
| Enabling tool on `NO_DELIVERY_SLOT` | **no** |

## Report contents

- [verification.md](verification.md) — anchor/caller inventory
- [01-orientation.md](01-orientation.md) — observation and livestock reads
- [02-send-tool.md](02-send-tool.md) — `send_to_processing`
- [03-acceptance-helper.md](03-acceptance-helper.md) — `processorDeliveryAcceptance` wiring
- [04-slots.md](04-slots.md) — `processorDeliverySlots` enforcement
- [05-queue.md](05-queue.md) — `get_processor_queue`
- [06-yield-and-welfare.md](06-yield-and-welfare.md) — dressing yield and welfare multipliers
- [07-settlement.md](07-settlement.md) — `settleDueProcessing`
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md) — fixed-seed season evidence
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes

## Method

- Seed: `1` for every runtime probe; `createRun({ seed: '1' })` + `createSession` + `invokeTool`.
- No live model provider was called.
- Staged state in the dressing/acceptance probes is disclosed in those documents; the staging only clears the purchase-arrival marker and sets a weighed pen.
- All probes are reproducible from the `.ts` files in `probes-current/` with `bun`.

