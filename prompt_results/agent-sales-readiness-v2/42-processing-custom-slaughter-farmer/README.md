# 42 - Processing custom slaughter farmer audit (agent-sales-readiness-v2)

Audit of the custom-slaughter / processor-delivery sales tech tree for agentic
readiness over a 365-day season. Source-only audit: runtime behavior is **not
re-probed** (see `verification.md`).

Lens: dressing yields, welfare multipliers, slots and fourteen-day receivables;
the advertised acceptance helper may be unwired.

## Stage documents

| Stage | Document | Headline result |
|---|---|---|
| 1 Orientation | `01-orientation.md` | Queue/capacity read is live and state-backed, but it is a hypothetical herd plan, not the booked delivery queue. |
| 2 Send tool | `02-send-tool.md` | `send_to_processing` is exposed, removes head and books a real receivable. |
| 3 Acceptance helper | `03-acceptance-helper.md` | `processorDeliveryAcceptance` **is** wired as a gate; its `priceMultiplier` is advisory and not the settled multiplier. |
| 4 Slots | `04-slots.md` | Slots constrain the requested day, but bookings are recorded against today, so future-day capacity is not enforced. |
| 5 Queue | `05-queue.md` | `get_processor_queue` reads state; it does not list pending processing deliveries. |
| 6 Yield and welfare | `06-yield-and-welfare.md` | Welfare and transport multipliers change the receivable; dressing yield applies only to feedlot/swine/broiler. |
| 7 Settlement | `07-settlement.md` | `settleDueProcessing` collects the receivable to cash on the night path. |
| 8 Settlement and evidence | `08-settlement-and-evidence.md` | Ledger legs are balanced and real; no runtime year replayed. |

## Findings and fixes

`findings-and-fixes.md` ranks every finding by severity with the exact
file/symbol fix. `verification.md` records method, constraints and caller
chains.
