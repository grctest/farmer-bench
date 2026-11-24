# Stage 2 — Protocol booking (v4, seed 1)

**Works (F-01/F-04/F-07/F-08 still fixed).** `src/farmbench/engine/advanced-reproduction.ts#scheduleSyncProtocol:126-188` is a real paid, gated mutation: one outstanding protocol per herd (`:147-149`), cash/dues/species/record-cap checks, and a balanced `veterinary`/`cash` posting (`#postProtocolFee:105-124`). `SYNC_PROTOCOLS:23-45` publishes profile cost/interval/efficacy. Record caps are enforced by `FOUNDATION_BOUNDS.maxSyncProtocols` and `invariants-extra.ts:454-476`. Probe: ovsynch booked day 1 on H-002 → `OK`; a second booking on the same herd would return `PRECONDITION_FAILED` (v3 behavior, not re-probed in v4).

**Still-open (AR-05).** `aiDay: Math.min(365, clock.day + profile.daysToAi)` (`advanced-reproduction.ts:161`) clamps to 365 with the same `yearIndex`; late bookings compress the interval and resolve early, with no cross-year rollover or lateness penalty. The invariant (`:454-476`) still requires `1 <= aiDay <= 365`.

**Agent impact.** Booking is money-correct and bounded; the late-booking edge case remains. Source-verified, runtime not re-probed.
