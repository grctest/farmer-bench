# Stage 1 — Orientation

**Works (source-verified + runtime-probed).** `get_processor_queue` is exposed (`src/farmbench/tools/registry/markets.ts:1506-1514`) and at seed 1 returned `accepted:[{id:"H-001",speciesId:"layer",head:60,slotDay:1,queuePosition:0}]`, `queued:[]`, `capacityUsed:60`, `dailyCapacity:60`, `remainingToday:60`, `capacityBasis:"herd-scale"`. `get_livestock_guide`, `get_herd_status` and `get_welfare_report` are dispatcher-reachable, and `lat.md/livestock.md` documents dressing yields and welfare at processing.

The read also reports `remainingToday` and `capacityUsed`, so the agent can see how many head fit before booking. It ignores caller `dailyCapacityHead`/`usedToday` overrides (`registry-livestock-depth.ts:92-94,116`).

**Broken / missing.** The read shows slot plan and accepted herds but not the *booked* `kind:'processing'` scheduled items (ids, due days, receivable amounts) created by `send_to_processing` (finding F-02). An agent cannot see when a specific receivable will convert.

**Fix.** Include scheduled processing items in the `get_processor_queue` payload with `id`, `dueDay` and `amountCents`.

Grounding: `lat.md/marketing-channels.md`, `lat.md/livestock.md`, `lat.md/tool-domains.md`.
