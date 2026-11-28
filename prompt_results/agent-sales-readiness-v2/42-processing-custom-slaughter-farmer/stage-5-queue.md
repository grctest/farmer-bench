# Stage 5 — Queue

**Works (source-verified + runtime-probed).** `get_processor_queue` (`src/farmbench/tools/registry/markets.ts:1506-1514`, `readOnly: true`) invokes `manageProcessorQueue` (`tools/livestock/registry-livestock-depth.ts:79-119`), which returns the slot plan from `processorDeliverySlots` plus `dailyCapacityHead`, `usedToday`, `remainingToday`, `capacityBasis` and `ignoredArgs`. Seed-1 output is quoted in stage 1.

**Broken / missing (finding F-02, LOW).** The read reflects slot capacity and the accepted herd list but not the *booked processing items* (`state.scheduled` entries with `kind:'processing'`) that carry the due day and receivable amount. After `send_to_processing`, an agent cannot read "which load is due on which day for how much" from this tool; it must infer from notices/state.

**Fix.** Extend `manageProcessorQueue` to map due `kind:'processing'` scheduled items into `bookings: [{id, herdId, dueDay, dueYearIndex, amountCents}]` and keep caller overrides in `ignoredArgs`.

Grounding: `lat.md/tool-domains.md`, `lat.md/livestock.md`, `lat.md/scheduler.md`.
