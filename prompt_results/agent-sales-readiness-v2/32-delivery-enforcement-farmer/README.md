# 32 - Delivery enforcement farmer

**Entity:** run one default seed season and one with delivery enforcement, call `sell_spot` in each, and record whether cash required a completed booking and haul. Try to settle without a booking and expect a rejection naming the enabling logistics tool.

**Lens:** a run-level seam turns spot sales into delivery-required; default runs may silently settle direct.

## Verdict

- **Overall: Partially functional.**
- **Technical result:** `deliveryEnforcementEnabled` exists and the `sell_spot` DELIVERY_REQUIRED / deferred branches are real. But the run-level setting is **bypassed in the default standard run**: `sell_spot` uses a local `hasDeliveryInfrastructure` helper that omits `configId === 'standard'`, so it computes `enforceDelivery = false` even though `deliveryEnforcementEnabled` returns `true` for a standard run. The sale then settles cash directly with no booking or haul.
- **Economic result:** the enforced path (when `enforceDelivery: true` is passed or elevator state exists) does gate on delivery; the default run does not. No 365-day run was performed (fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days).

Note: the prompt's premise "`deliveryEnforcementEnabled` may default off" is **wrong** - it defaults ON for `configId === 'standard'` (market-system.ts:262). The seam is real but caused by a divergent duplicate gate, not a default-off flag.

### Enhancement pass

Re-verified by source reading only (no harness run; runtime not re-probed). Verdict unchanged: **Partially functional -> Partially functional**. Counts: **4 confirmed / 0 corrected / 0 invalidated / 1 new**. All four original findings still reproduce. NEW-01 (Medium) was added: a named-but-unknown `lotId` is never rejected, so `preflightLot`/`lot` stay undefined and the delivery gate is skipped before `sellSpot` settles the first matching lot.

## Files

- [stage-1-2-orientation-flag-source.md](./stage-1-2-orientation-flag-source.md)
- [stage-3-4-sell-branches-booking.md](./stage-3-4-sell-branches-booking.md)
- [stage-5-6-settlement-default-probe.md](./stage-5-6-settlement-default-probe.md)
- [stage-7-8-evidence-settlement.md](./stage-7-8-evidence-settlement.md)
- [findings-and-fixes.md](./findings-and-fixes.md)
- [verification.md](./verification.md)
