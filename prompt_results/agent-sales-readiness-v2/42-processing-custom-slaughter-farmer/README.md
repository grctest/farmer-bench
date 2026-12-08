# Processing / custom-slaughter farmer — sales/valuation readiness audit

Entity: a processor-linked livestock farm that ships animals with `send_to_processing`, watches the processor queue, and collects the fourteen-day receivable.

**Overall verdict: Partially functional.** The send → acceptance → receivable → Night-cash loop works and the acceptance helper is wired, but slot capacity is booked on the wrong day (F42-1) and the queue read cannot see future bookings (F42-4).

**Economic result: Not verified.** No fixed-seed probe was authorized, so realised cash over 365 days is `not re-probed`. The payout formula is source-verified to use dressing yield, grade, welfare/transport multipliers and processor standing, but the resulting margin is not quantified.

Fixed setup for anything stated: seed 42 (brief default; the persona suggests `--seed 1`), current ruleset, "standard diversified farm", 365 days. The documented capacity-booking defect (F42-1) is a proposed probe, not an executed one.

**Enhancement pass:** 3 confirmed (F42-2, F42-3, F42-4), 2 corrected (F42-1 mechanism details, F42-5 premise; severities unchanged), 0 invalidated, 1 new (NEW-01). All claims re-derived from current source; runtime still not re-probed.

## Files

- [stage-1-2-orientation-and-send-tool.md](stage-1-2-orientation-and-send-tool.md)
- [stage-3-4-acceptance-and-slots.md](stage-3-4-acceptance-and-slots.md)
- [stage-5-6-queue-and-yield-welfare.md](stage-5-6-queue-and-yield-welfare.md)
- [stage-7-8-settlement-and-evidence.md](stage-7-8-settlement-and-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Stage verdicts

| Stage | Verdict | Core evidence |
|---|---|---|
| 1 Orientation | Fully functional | `get_processor_queue` (tools/registry/markets.ts:1938) → `manageProcessorQueue` (tools/livestock/registry-livestock-depth.ts:97) |
| 2 Send tool | Fully functional | `send_to_processing` (tools/registry/markets.ts:1304) mutates herd, posts receivable, books slot |
| 3 Acceptance helper | Fully functional | `processorDeliveryAcceptance` (engine/livestock-processing.ts:964) called at markets.ts:1636 |
| 4 Slots | Partially functional | `processorDeliverySlots` constrains the send, but the slot ledger is keyed to the send day, not the pickup day (F42-1) |
| 5 Queue | Partially functional | queue read is state-backed but only plans today (F42-4) |
| 6 Yield and welfare | Fully functional | dressing %, grade, transport and standing multipliers all feed the receivable (markets.ts:1574-1727) |
| 7 Settlement | Fully functional | `settleDueProcessing` (engine/market-system.ts:1004) runs on Night (market-system.ts:437) and posts cash |
| 8 Settlement/evidence | Partially verifiable | ledger wiring source-verified; 365-day outcome not re-probed |
