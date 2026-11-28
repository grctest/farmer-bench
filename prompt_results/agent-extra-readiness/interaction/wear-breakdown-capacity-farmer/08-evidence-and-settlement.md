# Stage 8 — Evidence and settlement

**Status: WORKS.** A fixed-seed probe shows slots falling with condition and cost charged.
*Evidence: runtime-probed + source-verified.*

Seed-1 probe: opening capacity `machines:11, trucks:1`; grounding all machines →
`machines:0, trucks:0` (runtime-probed). `buy_machine` succeeded and raised the fleet;
`repairQuoteCents`/`repairDowntimeDays` have live quoting callers; wear/fuel post to the
ledger through `postWorkOrderCosts`. The previously reported phantom-slot defect is
**now fixed** (`capacity.ts:231-232` uses `serviceable.length` whenever a fleet exists).

The fleet is not cosmetic: capacity follows machine condition and grounding. Residual
gaps are notice enabling-tool loss, explicit-only standard lay-up and deferred breakdown
cost — all visibility/finance framing, not slot rebinding.
