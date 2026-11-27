# Stage 5 — Reachability (`get_competitors`, `advancedSystemsToolEntries`)

**Frame:** seed `farmbench`, ruleset `standard`, 365-day horizon. Source-only; no runtime probe.

## Evidence matrix

| Claim | Source symbol / location | Class | Result |
|---|---|---|---|
| `get_competitors` is exposed once with an enabling tool | `tools/registry/advanced-systems.ts#competitorsTool:1847-1914`; `#advancedSystemsToolEntries:1918-1939` | source-verified | Present (`competitorsTool` at index 7) |
| Specific refusal when the queue is full | `tools/registry/logistics.ts:645-655,1235-1255` (`SLOT_FULL`, `npcBookedBu`, `nextAvailableDay`) | source-verified | Present in delivery/booking handlers, not in the read tool |
| Enabling tool disclosed | `logistics.ts:637` (`schedule_delivery`); `1200+` (`nextAvailableDay`) | source-verified | Present |

## Complete trace

- **Exposed:** `get_competitors` is `phase:'*'`, `readOnly:true`, domain `competitors`, and is registered exactly once in `advancedSystemsToolEntries` (`advanced-systems.ts:1927`). `providerVisibleTools()` includes it (`tools/registry.ts:736-738`), and `TOOL_REGISTRY` asserts name uniqueness (`634-644`).
- **Reachable:** no domain prerequisite or external-labour gate applies to this read; an agent on day 1 can call it. Its data includes `contractorSource:'npc_arena'` when any competitor exists (`competitor-arena.ts:262-263`) and the published contractor quote for the current week (`advanced-systems.ts:1887-1909`).
- **Executed:** the handler is pure; it spreads arena summary, rows and timestamps and returns unchanged state. No dispatcher idempotency concern for a read.
- **Effective / refusal:** the enabling path lives in the *write* tools. When NPC bookings plus farm bookings exceed receiving capacity, `schedule_delivery` and sale/delivery handlers return `SLOT_FULL` with the NPC contribution and a `nextAvailableDay`, naming `schedule_delivery` as the next action (`logistics.ts:637,645-655,1235-1255`). No hidden state is needed; npc-hansen's 1,750 bu/day is visible in the slot summary.
- **Gap (Low):** `get_competitors` itself never refuses — it is a read. The prompt's "get_competitors ... gives a specific refusal when the queue is full" is implemented one tool downstream; an agent that only reads competitors sees capacity but no refusal until it attempts a delivery. This is normal separation of read/write tools, not a dead mechanic.
- **Settled/durable:** the refusal is non-destructive (unchanged state returned) and retryable using the disclosed next day.

## Verdict

**Partially functional.** The enabling read is exposed and the queue-full refusal is specific, non-destructive and retryable; the refusal belongs to the delivery tool rather than `get_competitors` itself.
