# Processing / custom slaughter — agent-readiness audit

Lens: dressing yields, welfare multipliers, slots and fourteen-day receivables, with the advertised
acceptance helper possibly unwired. Persona: an AI agent running one fixed-seed 365-day season
through the public tool surface (no live model provider).

**Verdict: READY.** The processing tool books a real receivable, slot capacity is enforced through a
persisted ledger key, welfare and transport multipliers change the payout, and the acceptance helper
is live (not dead). Remaining items are minor: the "14-day" receivable matures on the pickup day, and
dressing percentages are hard-coded labels.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Queue, slots and weight bounds read live. |
| 2 | Send tool | [02-send-tool.md](02-send-tool.md) | `send_to_processing` removes head, books receivable. |
| 3 | Acceptance helper | [03-acceptance-helper.md](03-acceptance-helper.md) | Live at two call sites, not dead. |
| 4 | Slots | [04-slots.md](04-slots.md) | Daily capacity + booked head enforced. |
| 5 | Queue | [05-queue.md](05-queue.md) | `get_processor_queue` is state-backed. |
| 6 | Yield and welfare | [06-yield-and-welfare.md](06-yield-and-welfare.md) | Welfare/transport scale the payout. |
| 7 | Settlement | [07-settlement.md](07-settlement.md) | Receivable paid on Night at due day. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Cash lands, standing moves. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
